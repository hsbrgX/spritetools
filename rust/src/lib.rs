//! SpriteTool native core (Rust, zero dependencies, offline build).
//!
//! - [`pack`]: MaxRects + Basic shelf atlas packer, JSON in / JSON out.
//! - [`generate`]: Cocos2d plist (format 2) and character XML generators.
//! - [`jni`]: manual JNI exports for `app.spritetool.NativeBridge`.

pub mod generate;
pub mod jni;
pub mod json;
pub mod pack;
