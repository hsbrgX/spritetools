//! Sprite atlas packing: MaxRects (Best Short Side Fit) and Basic shelf.
//!
//! Input JSON:
//! ```json
//! {"frames":[{"name":"a.png","w":64,"h":32}, ...],
//!  "padding":2, "maxSize":2048, "allowRotate":true,
//!  "pot":false, "algorithm":"maxrects"}
//! ```
//! Defaults: padding 2, maxSize 2048, allowRotate true, pot false,
//! algorithm "maxrects" ("shelf" for the basic shelf packer).
//!
//! Output JSON:
//! ```json
//! {"width":128,"height":64,
//!  "placements":[{"name":"a.png","x":2,"y":2,"w":64,"h":32,"rotated":false}]}
//! ```
//! `w`/`h` in a placement are the placed size (swapped when rotated).
//! Padding is kept between frames and around all four edges.
//! On failure: `{"error":"..."}`.

use crate::json::{escape, parse};

#[derive(Debug, Clone)]
pub struct Frame {
    pub name: String,
    pub w: i64,
    pub h: i64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct Placement {
    pub name: String,
    pub x: i64,
    pub y: i64,
    pub w: i64,
    pub h: i64,
    pub rotated: bool,
}

#[derive(Debug, Clone)]
pub struct Options {
    pub padding: i64,
    pub max_size: i64,
    pub allow_rotate: bool,
    pub pot: bool,
    pub algorithm: String,
}

impl Default for Options {
    fn default() -> Self {
        Options {
            padding: 2,
            max_size: 2048,
            allow_rotate: true,
            pot: false,
            algorithm: "maxrects".to_string(),
        }
    }
}

pub fn pack_json(input: &str) -> String {
    match pack_json_inner(input) {
        Ok(s) => s,
        Err(e) => format!("{{\"error\":\"{}\"}}", escape(&e)),
    }
}

fn pack_json_inner(input: &str) -> Result<String, String> {
    let root = parse(input).map_err(|e| format!("invalid JSON: {}", e))?;
    let frames_v = root
        .get("frames")
        .and_then(|v| v.as_arr())
        .ok_or("missing \"frames\" array")?;
    let mut frames = Vec::with_capacity(frames_v.len());
    for (i, f) in frames_v.iter().enumerate() {
        let name = f
            .get("name")
            .and_then(|v| v.as_str())
            .ok_or_else(|| format!("frames[{}] missing \"name\"", i))?
            .to_string();
        let w = f
            .get("w")
            .and_then(|v| v.as_i64())
            .ok_or_else(|| format!("frames[{}] missing integer \"w\"", i))?;
        let h = f
            .get("h")
            .and_then(|v| v.as_i64())
            .ok_or_else(|| format!("frames[{}] missing integer \"h\"", i))?;
        if w <= 0 || h <= 0 {
            return Err(format!("frame \"{}\" has non-positive size {}x{}", name, w, h));
        }
        frames.push(Frame { name, w, h });
    }

    let mut opts = Options::default();
    if let Some(v) = root.get("padding") {
        opts.padding = v.as_i64().ok_or("\"padding\" must be an integer")?;
    }
    if let Some(v) = root.get("maxSize") {
        opts.max_size = v.as_i64().ok_or("\"maxSize\" must be an integer")?;
    }
    if let Some(v) = root.get("allowRotate") {
        opts.allow_rotate = v.as_bool().ok_or("\"allowRotate\" must be a boolean")?;
    }
    if let Some(v) = root.get("pot") {
        opts.pot = v.as_bool().ok_or("\"pot\" must be a boolean")?;
    }
    if let Some(v) = root.get("algorithm") {
        opts.algorithm = v
            .as_str()
            .ok_or("\"algorithm\" must be a string")?
            .to_ascii_lowercase();
    }
    if opts.padding < 0 {
        return Err("\"padding\" must be >= 0".into());
    }
    if opts.max_size <= 0 {
        return Err("\"maxSize\" must be > 0".into());
    }
    if opts.algorithm != "maxrects" && opts.algorithm != "shelf" {
        return Err(format!(
            "unknown algorithm \"{}\" (use \"maxrects\" or \"shelf\")",
            opts.algorithm
        ));
    }

    let (width, height, placements) = pack(&frames, &opts)?;

    let mut out = String::new();
    out.push_str(&format!("{{\"width\":{},\"height\":{},\"placements\":[", width, height));
    for (i, p) in placements.iter().enumerate() {
        if i > 0 {
            out.push(',');
        }
        out.push_str(&format!(
            "{{\"name\":\"{}\",\"x\":{},\"y\":{},\"w\":{},\"h\":{},\"rotated\":{}}}",
            escape(&p.name),
            p.x,
            p.y,
            p.w,
            p.h,
            p.rotated
        ));
    }
    out.push_str("]}");
    Ok(out)
}

/// Pack inflated rects (w+padding, h+padding) into a bin; the placement is
/// then offset by `padding`, which yields exactly `padding` px between
/// frames and around the edges. Final size = used bin extent + padding.
pub fn pack(frames: &[Frame], opts: &Options) -> Result<(i64, i64, Vec<Placement>), String> {
    if frames.is_empty() {
        return Ok((0, 0, Vec::new()));
    }
    let pad = opts.padding;
    // A single frame (plus edge padding on both sides) must fit maxSize.
    for f in frames {
        let fits = f.w + 2 * pad <= opts.max_size && f.h + 2 * pad <= opts.max_size;
        let fits_rot = opts.allow_rotate
            && f.h + 2 * pad <= opts.max_size
            && f.w + 2 * pad <= opts.max_size;
        if !fits && !fits_rot {
            return Err(format!(
                "frame \"{}\" ({}x{}) does not fit maxSize {} with padding {}",
                f.name, f.w, f.h, opts.max_size, pad
            ));
        }
    }

    // Sort largest-first for packing quality; remember original order.
    let mut order: Vec<usize> = (0..frames.len()).collect();
    order.sort_by(|&a, &b| {
        let (fa, fb) = (&frames[a], &frames[b]);
        let key = |f: &Frame| (f.w.max(f.h), f.w * f.h);
        key(fb).cmp(&key(fa))
    });
    let sorted: Vec<Frame> = order.iter().map(|&i| frames[i].clone()).collect();

    let total_area: i64 = sorted.iter().map(|f| (f.w + pad) * (f.h + pad)).sum();
    let bin_limit = opts.max_size - pad; // inflated bin; final = used + pad <= maxSize

    // Candidate bin sizes, smallest area first (then squarest), so the
    // first successful pack is a compact atlas instead of a long strip.
    let mut candidates: Vec<(i64, i64)> = Vec::new();
    if opts.pot {
        // Final size must be a power of two => bin = pot - pad.
        let mut pots = Vec::new();
        let mut p = 1i64;
        while p <= opts.max_size {
            pots.push(p);
            p *= 2;
        }
        for &pw in &pots {
            for &ph in &pots {
                candidates.push((pw - pad, ph - pad));
            }
        }
    } else {
        let side = ((total_area as f64).sqrt().ceil() as i64).max(1);
        let round16 = |v: i64| ((v + 15) / 16 * 16).clamp(1, bin_limit.max(1));
        let mut dims: Vec<i64> = vec![
            bin_limit,
            round16(side),
            round16(side * 5 / 4),
            round16(side * 3 / 2),
            round16(side * 2),
            round16(side * 3 / 4),
        ];
        let mut p = 64i64;
        while p <= bin_limit {
            dims.push(p);
            p *= 2;
        }
        dims.sort_unstable();
        dims.dedup();
        for &w in &dims {
            for &h in &dims {
                candidates.push((w, h));
            }
        }
    }
    candidates.retain(|&(w, h)| w > 0 && h > 0 && w * h >= total_area);
    // On exact ties prefer landscape (w >= h) so frames are not rotated
    // for zero benefit.
    candidates.sort_by_key(|&(w, h)| (w * h, w.max(h), (w - h).abs(), h > w));
    candidates.dedup();

    for (bin_w, bin_h) in candidates {
        let placed = if opts.algorithm == "shelf" {
            pack_shelf(&sorted, bin_w, bin_h, pad, opts.allow_rotate)
        } else {
            pack_maxrects(&sorted, bin_w, bin_h, pad, opts.allow_rotate)
        };
        if let Some(inflated) = placed {
            let used_w = inflated.iter().map(|p| p.x + p.w).max().unwrap_or(0);
            let used_h = inflated.iter().map(|p| p.y + p.h).max().unwrap_or(0);
            let (final_w, final_h) = if opts.pot {
                (next_pot(used_w + pad), next_pot(used_h + pad))
            } else {
                (used_w + pad, used_h + pad)
            };
            if final_w > opts.max_size || final_h > opts.max_size {
                continue;
            }
            // Convert inflated placements back: shift by pad, shrink by pad.
            let mut placements = vec![
                Placement {
                    name: String::new(),
                    x: 0,
                    y: 0,
                    w: 0,
                    h: 0,
                    rotated: false,
                };
                frames.len()
            ];
            for (sorted_idx, p) in inflated.iter().enumerate() {
                placements[order[sorted_idx]] = Placement {
                    name: p.name.clone(),
                    x: p.x + pad,
                    y: p.y + pad,
                    w: p.w - pad,
                    h: p.h - pad,
                    rotated: p.rotated,
                };
            }
            return Ok((final_w, final_h, placements));
        }
    }
    Err(format!(
        "{} frame(s) do not fit in {}x{} (padding {}, algorithm {})",
        frames.len(),
        opts.max_size,
        opts.max_size,
        pad,
        opts.algorithm
    ))
}

fn next_pot(v: i64) -> i64 {
    let mut p = 1i64;
    while p < v {
        p *= 2;
    }
    p
}

// ---------------------------------------------------------------- MaxRects

#[derive(Debug, Clone, Copy)]
struct Rect {
    x: i64,
    y: i64,
    w: i64,
    h: i64,
}

impl Rect {
    fn intersects(&self, o: &Rect) -> bool {
        o.x < self.x + self.w && o.x + o.w > self.x && o.y < self.y + self.h && o.y + o.h > self.y
    }
    fn contains(&self, o: &Rect) -> bool {
        o.x >= self.x && o.y >= self.y && o.x + o.w <= self.x + self.w && o.y + o.h <= self.y + self.h
    }
}

/// Placements here are inflated rects (size includes padding).
fn pack_maxrects(
    frames: &[Frame],
    bin_w: i64,
    bin_h: i64,
    pad: i64,
    allow_rotate: bool,
) -> Option<Vec<Placement>> {
    let mut free: Vec<Rect> = vec![Rect { x: 0, y: 0, w: bin_w, h: bin_h }];
    let mut out = Vec::with_capacity(frames.len());

    for f in frames {
        let iw = f.w + pad;
        let ih = f.h + pad;
        // Best Short Side Fit; tie-break Best Long Side Fit, then area.
        let mut best: Option<(i64, i64, i64, Rect, bool)> = None; // (short,long,area,rect,rotated)
        for fr in &free {
            for rotated in [false, true] {
                if rotated && (!allow_rotate || iw == ih) {
                    continue;
                }
                let (w, h) = if rotated { (ih, iw) } else { (iw, ih) };
                if w <= fr.w && h <= fr.h {
                    let leftover_h = fr.w - w;
                    let leftover_v = fr.h - h;
                    let short = leftover_h.min(leftover_v);
                    let long = leftover_h.max(leftover_v);
                    let cand = (
                        short,
                        long,
                        fr.w * fr.h,
                        Rect { x: fr.x, y: fr.y, w, h },
                        rotated,
                    );
                    if best.as_ref().map_or(true, |b| {
                        (cand.0, cand.1, cand.2, cand.4) < (b.0, b.1, b.2, b.4)
                    }) {
                        best = Some(cand);
                    }
                }
            }
        }
        let (_, _, _, placed, rotated) = best?;
        out.push(Placement {
            name: f.name.clone(),
            x: placed.x,
            y: placed.y,
            w: placed.w,
            h: placed.h,
            rotated,
        });
        // Split every free rect intersecting the placed rect.
        let mut i = 0;
        while i < free.len() {
            let fr = free[i];
            if !fr.intersects(&placed) {
                i += 1;
                continue;
            }
            free.remove(i);
            // Left / right / top / bottom remainders.
            if placed.x > fr.x {
                free.push(Rect { x: fr.x, y: fr.y, w: placed.x - fr.x, h: fr.h });
            }
            if placed.x + placed.w < fr.x + fr.w {
                free.push(Rect {
                    x: placed.x + placed.w,
                    y: fr.y,
                    w: fr.x + fr.w - (placed.x + placed.w),
                    h: fr.h,
                });
            }
            if placed.y > fr.y {
                free.push(Rect { x: fr.x, y: fr.y, w: fr.w, h: placed.y - fr.y });
            }
            if placed.y + placed.h < fr.y + fr.h {
                free.push(Rect {
                    x: fr.x,
                    y: placed.y + placed.h,
                    w: fr.w,
                    h: fr.y + fr.h - (placed.y + placed.h),
                });
            }
        }
        // Prune free rects contained in another.
        let mut i = 0;
        while i < free.len() {
            let mut j = i + 1;
            let mut remove_i = false;
            while j < free.len() {
                if free[j].contains(&free[i]) {
                    remove_i = true;
                    break;
                }
                if free[i].contains(&free[j]) {
                    free.remove(j);
                } else {
                    j += 1;
                }
            }
            if remove_i {
                free.remove(i);
            } else {
                i += 1;
            }
        }
    }
    Some(out)
}

// ------------------------------------------------------------------- Shelf

fn pack_shelf(
    frames: &[Frame],
    bin_w: i64,
    bin_h: i64,
    pad: i64,
    allow_rotate: bool,
) -> Option<Vec<Placement>> {
    struct Shelf {
        y: i64,
        height: i64,
        x_cursor: i64,
    }
    let mut shelves: Vec<Shelf> = Vec::new();
    let mut out = Vec::with_capacity(frames.len());

    for f in frames {
        let iw = f.w + pad;
        let ih = f.h + pad;
        // Try existing shelves first (best height fit), both orientations.
        let mut best: Option<(i64, usize, bool)> = None; // (wasted height, shelf idx, rotated)
        for (idx, s) in shelves.iter().enumerate() {
            for rotated in [false, true] {
                if rotated && (!allow_rotate || iw == ih) {
                    continue;
                }
                let (w, h) = if rotated { (ih, iw) } else { (iw, ih) };
                if h <= s.height && s.x_cursor + w <= bin_w {
                    let waste = s.height - h;
                    if best.as_ref().map_or(true, |b| waste < b.0) {
                        best = Some((waste, idx, rotated));
                    }
                }
            }
        }
        if let Some((_, idx, rotated)) = best {
            let (w, h) = if rotated { (ih, iw) } else { (iw, ih) };
            let s = &mut shelves[idx];
            out.push(Placement {
                name: f.name.clone(),
                x: s.x_cursor,
                y: s.y,
                w,
                h,
                rotated,
            });
            s.x_cursor += w;
            continue;
        }
        // New shelf: prefer the orientation with the smaller height that
        // still fits the bin width.
        let y = shelves.last().map_or(0, |s| s.y + s.height);
        let options: [(i64, i64, bool); 2] = [(iw, ih, false), (ih, iw, true)];
        let mut chosen: Option<(i64, i64, bool)> = None;
        for (w, h, rotated) in options {
            if rotated && !allow_rotate {
                continue;
            }
            if w <= bin_w && y + h <= bin_h {
                if chosen.as_ref().map_or(true, |c| h < c.1) {
                    chosen = Some((w, h, rotated));
                }
            }
        }
        let (w, h, rotated) = chosen?;
        shelves.push(Shelf { y, height: h, x_cursor: w });
        out.push(Placement {
            name: f.name.clone(),
            x: 0,
            y,
            w,
            h,
            rotated,
        });
    }
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn is_pot(v: i64) -> bool { v > 0 && v & (v - 1) == 0 }

    fn frames(specs: &[(&str, i64, i64)]) -> Vec<Frame> {
        specs
            .iter()
            .map(|(n, w, h)| Frame { name: n.to_string(), w: *w, h: *h })
            .collect()
    }

    fn assert_valid(
        frames: &[Frame],
        opts: &Options,
        width: i64,
        height: i64,
        placements: &[Placement],
    ) {
        assert_eq!(placements.len(), frames.len());
        assert!(width <= opts.max_size && height <= opts.max_size);
        if opts.pot {
            assert!(is_pot(width) && is_pot(height));
        }
        for p in placements {
            let f = frames.iter().find(|f| f.name == p.name).unwrap();
            if p.rotated {
                assert_eq!((p.w, p.h), (f.h, f.w), "rotated size {}", p.name);
                assert!(opts.allow_rotate);
            } else {
                assert_eq!((p.w, p.h), (f.w, f.h), "size {}", p.name);
            }
            // Edge padding on all sides.
            assert!(p.x >= opts.padding && p.y >= opts.padding, "edge pad {}", p.name);
            assert!(p.x + p.w + opts.padding <= width, "right pad {}", p.name);
            assert!(p.y + p.h + opts.padding <= height, "bottom pad {}", p.name);
        }
        // Pairwise: inflated rects (frame + padding) must not overlap,
        // which guarantees >= padding gap between frames.
        for i in 0..placements.len() {
            for j in i + 1..placements.len() {
                let (a, b) = (&placements[i], &placements[j]);
                let overlap = a.x < b.x + b.w + opts.padding
                    && b.x < a.x + a.w + opts.padding
                    && a.y < b.y + b.h + opts.padding
                    && b.y < a.y + a.h + opts.padding;
                assert!(!overlap, "overlap/padding: {} vs {}", a.name, b.name);
            }
        }
    }

    #[test]
    fn single_frame_padding_and_size() {
        let fs = frames(&[("a.png", 64, 32)]);
        let opts = Options::default();
        let (w, h, ps) = pack(&fs, &opts).unwrap();
        assert_eq!((w, h), (68, 36)); // 64+2*2, 32+2*2
        assert_eq!((ps[0].x, ps[0].y), (2, 2));
        assert_valid(&fs, &opts, w, h, &ps);
    }

    #[test]
    fn many_frames_no_overlap_maxrects_and_shelf() {
        let mut specs = Vec::new();
        // Deterministic pseudo-random sizes.
        let mut seed = 12345u64;
        let mut rnd = move || {
            seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1);
            (seed >> 33) as i64
        };
        for i in 0..120 {
            specs.push((format!("f{:03}.png", i), 8 + rnd() % 120, 8 + rnd() % 120));
        }
        let fs: Vec<Frame> = specs
            .iter()
            .map(|(n, w, h)| Frame { name: n.clone(), w: *w, h: *h })
            .collect();
        for algo in ["maxrects", "shelf"] {
            let opts = Options { algorithm: algo.into(), ..Default::default() };
            let (w, h, ps) = pack(&fs, &opts).unwrap();
            assert_valid(&fs, &opts, w, h, &ps);
            // Output order matches input order.
            for (p, f) in ps.iter().zip(fs.iter()) {
                assert_eq!(p.name, f.name);
            }
        }
    }

    #[test]
    fn rotation_used_when_needed() {
        // A 120x40 frame only fits a 50x130 bin when rotated (both packers).
        let fs = frames(&[("wide.png", 120, 40)]);
        let ps = pack_maxrects(&fs, 50, 130, 0, true).unwrap();
        assert!(ps[0].rotated);
        assert_eq!((ps[0].w, ps[0].h), (40, 120));
        assert!(pack_maxrects(&fs, 50, 130, 0, false).is_none());
        let ps = pack_shelf(&fs, 50, 130, 0, true).unwrap();
        assert!(ps[0].rotated);
        assert!(pack_shelf(&fs, 50, 130, 0, false).is_none());

        // Rotation never lets a frame exceed the square maxSize.
        let fs3 = frames(&[("tall.png", 40, 300)]);
        let opts3 = Options { max_size: 256, padding: 2, allow_rotate: true, ..Default::default() };
        assert!(pack(&fs3, &opts3).is_err());

        // allowRotate=false is honoured end to end.
        let fs2 = frames(&[("a.png", 100, 30), ("b.png", 30, 100), ("c.png", 60, 60)]);
        let opts2 = Options { allow_rotate: false, ..Default::default() };
        let (w, h, ps) = pack(&fs2, &opts2).unwrap();
        assert!(ps.iter().all(|p| !p.rotated));
        assert_valid(&fs2, &opts2, w, h, &ps);
    }

    #[test]
    fn pot_rounds_up() {
        let fs = frames(&[("a.png", 100, 50), ("b.png", 60, 60), ("c.png", 30, 90)]);
        let opts = Options { pot: true, ..Default::default() };
        let (w, h, ps) = pack(&fs, &opts).unwrap();
        assert!(is_pot(w) && is_pot(h));
        assert_valid(&fs, &opts, w, h, &ps);
    }

    #[test]
    fn too_big_errors() {
        let fs = frames(&[("big.png", 3000, 10)]);
        assert!(pack(&fs, &Options::default()).is_err());
        // Many frames exceeding maxSize area.
        let fs: Vec<Frame> = (0..50)
            .map(|i| Frame { name: format!("f{}", i), w: 500, h: 500 })
            .collect();
        let opts = Options { max_size: 1024, ..Default::default() };
        assert!(pack(&fs, &opts).is_err());
        // JSON surface returns {"error":...}
        let out = pack_json(r#"{"frames":[{"name":"big.png","w":3000,"h":10}]}"#);
        assert!(out.starts_with("{\"error\""), "{}", out);
    }

    #[test]
    fn json_round_trip() {
        let out = pack_json(
            r#"{"frames":[{"name":"a.png","w":64,"h":32},{"name":"b.png","w":32,"h":32}],"padding":4,"maxSize":512,"allowRotate":false,"pot":true,"algorithm":"shelf"}"#,
        );
        let v = parse(&out).unwrap();
        assert!(v.get("error").is_none(), "{}", out);
        let w = v.get("width").unwrap().as_i64().unwrap();
        let h = v.get("height").unwrap().as_i64().unwrap();
        assert!(is_pot(w) && is_pot(h));
        let ps = v.get("placements").unwrap().as_arr().unwrap();
        assert_eq!(ps.len(), 2);
        assert_eq!(ps[0].get("name").unwrap().as_str(), Some("a.png"));
        assert_eq!(ps[0].get("x").unwrap().as_i64(), Some(4));
        // Invalid inputs.
        assert!(pack_json("not json").contains("\"error\""));
        assert!(pack_json(r#"{"frames":[{"name":"a","w":0,"h":5}]}"#).contains("\"error\""));
        assert!(pack_json(r#"{"frames":[],"algorithm":"nope"}"#).contains("\"error\""));
        assert_eq!(pack_json(r#"{"frames":[]}"#), r#"{"width":0,"height":0,"placements":[]}"#);
    }

    #[test]
    fn zero_padding() {
        let fs = frames(&[("a.png", 50, 50), ("b.png", 50, 50)]);
        let opts = Options { padding: 0, ..Default::default() };
        let (w, h, ps) = pack(&fs, &opts).unwrap();
        assert_eq!(w * h, 50 * 100);
        assert_valid(&fs, &opts, w, h, &ps);
    }
}
