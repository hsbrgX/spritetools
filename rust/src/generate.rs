//! Cocos2d plist (format 2) and character XML generators.
//!
//! plist input JSON:
//! ```json
//! {"texture":"sheet.png","width":256,"height":128,
//!  "frames":[{"name":"a.png","x":2,"y":2,"w":64,"h":32,"rotated":false,
//!             "offsetX":0,"offsetY":0,"sourceW":64,"sourceH":32,
//!             "sourceX":0,"sourceY":0}]}
//! ```
//! `w`/`h` are the placed size in the atlas (already swapped when rotated,
//! as returned by the packer). In the plist `frame` rect, Cocos2d stores
//! the *unrotated* size, so for rotated frames w/h are swapped back.
//! Optional per frame: offsetX/offsetY (default 0), sourceW/sourceH
//! (default: unrotated w/h), sourceX/sourceY (default 0).
//! Returns the plist text, or `{"error":"..."}` JSON on bad input.
//!
//! Character XML input JSON:
//! ```json
//! {"character":"Gojo",
//!  "animations":[{"name":"Idle","frames":[
//!     {"frameName":"Gojo_Idle_01.png","delay":0.1,
//!      "events":[{"name":"setCommand","value":"..."}]}]}]}
//! ```
//! Emits `<character><animation name="Idle"><frame frameName=".." delay="..">`
//! with optional `<event name=".." value=".."/>` children. `delay` optional.

use crate::json::{escape, fmt_num, parse, Value};

fn xml_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            c => out.push(c),
        }
    }
    out
}

fn err_json(e: &str) -> String {
    format!("{{\"error\":\"{}\"}}", escape(e))
}

fn num(v: Option<&Value>, default: f64) -> f64 {
    v.and_then(|x| x.as_f64()).unwrap_or(default)
}

pub fn plist_json(input: &str) -> String {
    match plist_inner(input) {
        Ok(s) => s,
        Err(e) => err_json(&e),
    }
}

fn plist_inner(input: &str) -> Result<String, String> {
    let root = parse(input).map_err(|e| format!("invalid JSON: {}", e))?;
    let texture = root
        .get("texture")
        .and_then(|v| v.as_str())
        .unwrap_or("sheet.png");
    let width = root
        .get("width")
        .and_then(|v| v.as_i64())
        .ok_or("missing integer \"width\"")?;
    let height = root
        .get("height")
        .and_then(|v| v.as_i64())
        .ok_or("missing integer \"height\"")?;
    let frames = root
        .get("frames")
        .and_then(|v| v.as_arr())
        .ok_or("missing \"frames\" array")?;

    let mut out = String::new();
    out.push_str("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
    out.push_str("<!DOCTYPE plist PUBLIC \"-//Apple//DTD PLIST 1.0//EN\" \"http://www.apple.com/DTDs/PropertyList-1.0.dtd\">\n");
    out.push_str("<plist version=\"1.0\">\n<dict>\n\t<key>frames</key>\n\t<dict>\n");
    for (i, f) in frames.iter().enumerate() {
        let name = f
            .get("name")
            .and_then(|v| v.as_str())
            .ok_or_else(|| format!("frames[{}] missing \"name\"", i))?;
        let req = |k: &str| -> Result<i64, String> {
            f.get(k)
                .and_then(|v| v.as_i64())
                .ok_or_else(|| format!("frames[{}] missing integer \"{}\"", i, k))
        };
        let (x, y, w, h) = (req("x")?, req("y")?, req("w")?, req("h")?);
        let rotated = f.get("rotated").and_then(|v| v.as_bool()).unwrap_or(false);
        // Cocos2d frame rect holds the unrotated size.
        let (uw, uh) = if rotated { (h, w) } else { (w, h) };
        let ox = num(f.get("offsetX"), 0.0);
        let oy = num(f.get("offsetY"), 0.0);
        let sw = num(f.get("sourceW"), uw as f64);
        let sh = num(f.get("sourceH"), uh as f64);
        let sx = num(f.get("sourceX"), 0.0);
        let sy = num(f.get("sourceY"), 0.0);
        out.push_str(&format!(
            "\t\t<key>{}</key>\n\t\t<dict>\n\
             \t\t\t<key>frame</key>\n\t\t\t<string>{{{{{},{}}},{{{},{}}}}}</string>\n\
             \t\t\t<key>offset</key>\n\t\t\t<string>{{{},{}}}</string>\n\
             \t\t\t<key>rotated</key>\n\t\t\t<{}/>\n\
             \t\t\t<key>sourceColorRect</key>\n\t\t\t<string>{{{{{},{}}},{{{},{}}}}}</string>\n\
             \t\t\t<key>sourceSize</key>\n\t\t\t<string>{{{},{}}}</string>\n\
             \t\t</dict>\n",
            xml_escape(name),
            x,
            y,
            uw,
            uh,
            fmt_num(ox),
            fmt_num(oy),
            if rotated { "true" } else { "false" },
            fmt_num(sx),
            fmt_num(sy),
            fmt_num(sw),
            fmt_num(sh),
            fmt_num(sw),
            fmt_num(sh),
        ));
    }
    out.push_str(&format!(
        "\t</dict>\n\t<key>metadata</key>\n\t<dict>\n\
         \t\t<key>format</key>\n\t\t<integer>2</integer>\n\
         \t\t<key>realTextureFileName</key>\n\t\t<string>{}</string>\n\
         \t\t<key>size</key>\n\t\t<string>{{{},{}}}</string>\n\
         \t\t<key>textureFileName</key>\n\t\t<string>{}</string>\n\
         \t</dict>\n</dict>\n</plist>\n",
        xml_escape(texture),
        width,
        height,
        xml_escape(texture),
    ));
    Ok(out)
}

pub fn character_xml_json(input: &str) -> String {
    match character_xml_inner(input) {
        Ok(s) => s,
        Err(e) => err_json(&e),
    }
}

fn character_xml_inner(input: &str) -> Result<String, String> {
    let root = parse(input).map_err(|e| format!("invalid JSON: {}", e))?;
    let character = root
        .get("character")
        .and_then(|v| v.as_str())
        .ok_or("missing \"character\"")?;
    let animations = root
        .get("animations")
        .and_then(|v| v.as_arr())
        .ok_or("missing \"animations\" array")?;

    let mut out = String::new();
    out.push_str("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
    out.push_str(&format!("<character name=\"{}\">\n", xml_escape(character)));
    for (ai, anim) in animations.iter().enumerate() {
        let name = anim
            .get("name")
            .and_then(|v| v.as_str())
            .ok_or_else(|| format!("animations[{}] missing \"name\"", ai))?;
        let frames = anim
            .get("frames")
            .and_then(|v| v.as_arr())
            .ok_or_else(|| format!("animations[{}] missing \"frames\" array", ai))?;
        out.push_str(&format!("\t<animation name=\"{}\">\n", xml_escape(name)));
        for (fi, fr) in frames.iter().enumerate() {
            let frame_name = fr
                .get("frameName")
                .and_then(|v| v.as_str())
                .ok_or_else(|| format!("animations[{}].frames[{}] missing \"frameName\"", ai, fi))?;
            let delay = fr.get("delay").and_then(|v| v.as_f64());
            let events = fr.get("events").and_then(|v| v.as_arr());
            let mut attrs = format!("frameName=\"{}\"", xml_escape(frame_name));
            if let Some(d) = delay {
                attrs.push_str(&format!(" delay=\"{}\"", fmt_num(d)));
            }
            match events {
                Some(evs) if !evs.is_empty() => {
                    out.push_str(&format!("\t\t<frame {}>\n", attrs));
                    for ev in evs {
                        let en = ev.get("name").and_then(|v| v.as_str()).unwrap_or("");
                        let eval = ev.get("value").and_then(|v| v.as_str()).unwrap_or("");
                        out.push_str(&format!(
                            "\t\t\t<event name=\"{}\" value=\"{}\"/>\n",
                            xml_escape(en),
                            xml_escape(eval)
                        ));
                    }
                    out.push_str("\t\t</frame>\n");
                }
                _ => out.push_str(&format!("\t\t<frame {}/>\n", attrs)),
            }
        }
        out.push_str("\t</animation>\n");
    }
    out.push_str("</character>\n");
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plist_format2_with_rotation_and_offset() {
        let out = plist_json(
            r#"{"texture":"sheet.png","width":256,"height":128,"frames":[
                {"name":"a.png","x":2,"y":2,"w":64,"h":32,"rotated":false,"offsetX":1.5,"offsetY":-3,"sourceW":70,"sourceH":40},
                {"name":"b.png","x":70,"y":2,"w":32,"h":64,"rotated":true}]}"#,
        );
        assert!(out.contains("<key>a.png</key>"), "{}", out);
        assert!(out.contains("<string>{{2,2},{64,32}}</string>"), "{}", out);
        assert!(out.contains("<string>{1.5,-3}</string>"), "{}", out);
        assert!(out.contains("<string>{70,40}</string>"), "{}", out);
        // Rotated: frame rect stores unrotated size (64x32), rotated=true.
        assert!(out.contains("<string>{{70,2},{64,32}}</string>"), "{}", out);
        assert!(out.contains("<true/>"), "{}", out);
        assert!(out.contains("<integer>2</integer>"), "{}", out);
        assert!(out.contains("<string>{256,128}</string>"), "{}", out);
        assert!(plist_json("{}").contains("\"error\""));
    }

    #[test]
    fn character_xml() {
        let out = character_xml_json(
            r#"{"character":"Gojo","animations":[{"name":"Idle","frames":[
                {"frameName":"Gojo_Idle_01.png","delay":0.1},
                {"frameName":"Gojo_Idle_02.png","delay":0.25,
                 "events":[{"name":"setCommand","value":"attack"}]}]}]}"#,
        );
        assert!(out.contains("<character name=\"Gojo\">"), "{}", out);
        assert!(out.contains("<frame frameName=\"Gojo_Idle_01.png\" delay=\"0.1\"/>"), "{}", out);
        assert!(out.contains("<event name=\"setCommand\" value=\"attack\"/>"), "{}", out);
        assert!(character_xml_json("{}").contains("\"error\""));
    }
}
