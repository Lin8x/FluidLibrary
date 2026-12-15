//! WebAssembly bindings for the web app (and the desktop and Android shells, which run it).
//! Two objects: `FluidCore` (the library, one JSON `call`) and `BookFile` (one opened book).

use fluidlibrary_core::formats::Book;
use fluidlibrary_core::App;
use wasm_bindgen::prelude::*;

fn js_err(e: impl std::fmt::Display) -> JsValue {
    JsValue::from_str(&e.to_string())
}

#[wasm_bindgen]
pub struct FluidCore {
    app: App,
}

#[wasm_bindgen]
impl FluidCore {
    #[wasm_bindgen(constructor)]
    pub fn new(data: Option<Vec<u8>>, key: Option<Vec<u8>>, node: f64) -> Result<FluidCore, JsValue> {
        Ok(FluidCore { app: App::new(data.as_deref(), key.as_deref(), node as u64).map_err(js_err)? })
    }

    /// Run a command; arguments and result are JSON strings.
    pub fn call(&mut self, cmd: &str, args: &str) -> String {
        let a = serde_json::from_str(args).unwrap_or(serde_json::Value::Null);
        self.app.call(cmd, &a).to_string()
    }

    /// Library bytes to save, or undefined if nothing changed.
    #[wasm_bindgen(js_name = takeData)]
    pub fn take_data(&mut self) -> Option<Vec<u8>> {
        self.app.take_data()
    }
}

#[wasm_bindgen]
pub struct BookFile {
    book: Book,
}

#[wasm_bindgen]
impl BookFile {
    /// Open a book file. Throws "pdf" for PDFs (the web layer renders those).
    #[wasm_bindgen(constructor)]
    pub fn new(name: &str, data: Vec<u8>) -> Result<BookFile, JsValue> {
        Ok(BookFile { book: Book::open(name, data).map_err(js_err)? })
    }

    /// Metadata, table of contents and chapter list, as JSON.
    pub fn info(&self) -> String {
        serde_json::to_string(self.book.info()).unwrap_or_default()
    }

    /// One chapter: `{html, path}` as JSON.
    pub fn chapter(&self, i: usize) -> Result<String, JsValue> {
        self.book.chapter(i).map(|c| serde_json::to_string(&c).unwrap_or_default()).map_err(js_err)
    }

    /// A picture or other file inside the book. The MIME type is in `resourceType`.
    pub fn resource(&self, path: &str) -> Result<Vec<u8>, JsValue> {
        self.book.resource(path).map(|r| r.1).map_err(js_err)
    }

    #[wasm_bindgen(js_name = resourceType)]
    pub fn resource_type(&self, path: &str) -> String {
        fluidlibrary_core::formats::mime_of(path).to_string()
    }
}

/// SHA-256 of a file, as hex (a book's identity, for duplicates).
#[wasm_bindgen(js_name = fileHash)]
pub fn file_hash(data: &[u8]) -> String {
    fluidlibrary_core::sha256_hex(data)
}

/// "epub", "pdf", "docx", "doc", "cbz", "fb2", "txt", "mobi", "cbr" or "unknown".
#[wasm_bindgen]
pub fn sniff(data: &[u8], name: &str) -> String {
    fluidlibrary_core::formats::sniff(data, name).to_string()
}
