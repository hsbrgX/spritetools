//! Manual JNI bindings (no `jni` crate; zero-dependency offline build).
//!
//! Only three entries of the JNI function table are used. Their indices
//! were verified against the NDK 27 `jni.h` (`struct JNINativeInterface`):
//!   NewStringUTF          = 167
//!   GetStringUTFLength    = 168 (unused, kept as placeholder)
//!   GetStringUTFChars     = 169
//!   ReleaseStringUTFChars = 170
//! A unit test asserts the byte offsets of these fields.
//!
//! Java side (package app.spritetool, class NativeBridge):
//!   public native String packJson(String json);
//!   public native String plistJson(String json);
//!   public native String characterXmlJson(String json);

use std::ffi::{c_char, c_void, CStr};
use std::panic::catch_unwind;

pub type JObject = *mut c_void;
pub type JClass = JObject;
pub type JString = JObject;
/// In C, `JNIEnv` is `const struct JNINativeInterface*` and every JNI
/// function receives a `JNIEnv*`.
pub type JNIEnv = *const JNINativeInterface;

type NewStringUtfFn = unsafe extern "C" fn(*mut JNIEnv, *const c_char) -> JString;
type GetStringUtfCharsFn =
    unsafe extern "C" fn(*mut JNIEnv, JString, *mut u8) -> *const c_char;
type ReleaseStringUtfCharsFn = unsafe extern "C" fn(*mut JNIEnv, JString, *const c_char);

#[repr(C)]
pub struct JNINativeInterface {
    /// Indices 0..=166: reserved0-3, GetVersion, DefineClass, ...,
    /// ReleaseStringChars. Unused here.
    _reserved: [*const c_void; 167],
    /// Index 167.
    new_string_utf: NewStringUtfFn,
    /// Index 168: GetStringUTFLength (unused).
    _get_string_utf_length: *const c_void,
    /// Index 169.
    get_string_utf_chars: GetStringUtfCharsFn,
    /// Index 170.
    release_string_utf_chars: ReleaseStringUtfCharsFn,
}

/// Decode JNI modified UTF-8 (as returned by GetStringUTFChars) into a
/// Rust String. Handles the C0 80 encoding of NUL and surrogate pairs
/// encoded as two 3-byte sequences. Invalid sequences become U+FFFD.
pub fn decode_modified_utf8(bytes: &[u8]) -> String {
    let mut units: Vec<u16> = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        let b = bytes[i];
        if b < 0x80 {
            units.push(b as u16);
            i += 1;
        } else if b & 0xE0 == 0xC0 && i + 1 < bytes.len() {
            let v = ((b as u16 & 0x1F) << 6) | (bytes[i + 1] as u16 & 0x3F);
            units.push(v);
            i += 2;
        } else if b & 0xF0 == 0xE0 && i + 2 < bytes.len() {
            let v = ((b as u16 & 0x0F) << 12)
                | ((bytes[i + 1] as u16 & 0x3F) << 6)
                | (bytes[i + 2] as u16 & 0x3F);
            units.push(v);
            i += 3;
        } else {
            units.push(0xFFFD);
            i += 1;
        }
    }
    String::from_utf16_lossy(&units)
}

/// Encode a Rust string as JNI modified UTF-8 bytes (without the trailing
/// NUL), as expected by NewStringUTF.
pub fn encode_modified_utf8(s: &str) -> Vec<u8> {
    let mut out = Vec::with_capacity(s.len());
    for unit in s.encode_utf16() {
        match unit {
            0 => out.extend_from_slice(&[0xC0, 0x80]),
            1..=0x7F => out.push(unit as u8),
            0x80..=0x7FF => {
                out.push(0xC0 | (unit >> 6) as u8);
                out.push(0x80 | (unit & 0x3F) as u8);
            }
            _ => {
                out.push(0xE0 | (unit >> 12) as u8);
                out.push(0x80 | ((unit >> 6) & 0x3F) as u8);
                out.push(0x80 | (unit & 0x3F) as u8);
            }
        }
    }
    out
}

/// Read a Java string, run `f`, and return the result as a new Java string.
/// Returns null only if env/input is null or NewStringUTF fails.
unsafe fn with_jstring(
    env: *mut JNIEnv,
    input: JString,
    f: impl FnOnce(&str) -> String,
) -> JString {
    if env.is_null() || (*env).is_null() || input.is_null() {
        return std::ptr::null_mut();
    }
    let table = &**env;
    let chars = (table.get_string_utf_chars)(env, input, std::ptr::null_mut());
    if chars.is_null() {
        return std::ptr::null_mut();
    }
    let bytes = CStr::from_ptr(chars).to_bytes().to_vec();
    (table.release_string_utf_chars)(env, input, chars);

    let text = decode_modified_utf8(&bytes);
    let result = catch_unwind(std::panic::AssertUnwindSafe(|| f(&text)))
        .unwrap_or_else(|_| "{\"error\":\"internal panic in native core\"}".to_string());

    let mut encoded = encode_modified_utf8(&result);
    encoded.push(0);
    (table.new_string_utf)(env, encoded.as_ptr() as *const c_char)
}

#[no_mangle]
pub extern "C" fn Java_app_spritetool_NativeBridge_packJson(
    env: *mut JNIEnv,
    _this: JObject,
    input: JString,
) -> JString {
    unsafe { with_jstring(env, input, crate::pack::pack_json) }
}

#[no_mangle]
pub extern "C" fn Java_app_spritetool_NativeBridge_plistJson(
    env: *mut JNIEnv,
    _this: JObject,
    input: JString,
) -> JString {
    unsafe { with_jstring(env, input, crate::generate::plist_json) }
}

#[no_mangle]
pub extern "C" fn Java_app_spritetool_NativeBridge_characterXmlJson(
    env: *mut JNIEnv,
    _this: JObject,
    input: JString,
) -> JString {
    unsafe { with_jstring(env, input, crate::generate::character_xml_json) }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    #[cfg(target_pointer_width = "64")]
    fn jni_table_offsets_match_ndk_header() {
        // Indices from NDK jni.h struct JNINativeInterface, 8 bytes each.
        assert_eq!(std::mem::offset_of!(JNINativeInterface, new_string_utf), 167 * 8);
        assert_eq!(std::mem::offset_of!(JNINativeInterface, get_string_utf_chars), 169 * 8);
        assert_eq!(
            std::mem::offset_of!(JNINativeInterface, release_string_utf_chars),
            170 * 8
        );
    }

    #[test]
    fn modified_utf8_round_trip() {
        for s in ["plain ascii", "éè unicode", "emoji 😀 sprite", "nul\u{0}inside", ""] {
            let enc = encode_modified_utf8(s);
            assert!(!enc.contains(&0), "modified utf8 must not contain NUL");
            assert_eq!(decode_modified_utf8(&enc), s);
        }
        // NUL is C0 80 in modified UTF-8.
        assert_eq!(encode_modified_utf8("\u{0}"), vec![0xC0, 0x80]);
        // Supplementary char = surrogate pair, two 3-byte sequences.
        assert_eq!(encode_modified_utf8("😀").len(), 6);
    }
}
