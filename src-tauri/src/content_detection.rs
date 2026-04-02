use regex::Regex;
use once_cell::sync::Lazy;

#[derive(Debug, Clone, PartialEq)]
pub enum ContentType {
    Text,
    Code,
    Url,
    Json,
    Image,
}

impl ContentType {
    pub fn as_str(&self) -> &'static str {
        match self {
            ContentType::Text => "text",
            ContentType::Code => "code",
            ContentType::Url => "url",
            ContentType::Json => "json",
            ContentType::Image => "image",
        }
    }
}

static URL_REGEX: Lazy<Regex> = Lazy::new(|| {
    Regex::new(r"^https?://[^\s/$.?#].[^\s]*$").unwrap()
});

static UTM_REGEX: Lazy<Regex> = Lazy::new(|| {
    Regex::new(r"[?&](utm_source|utm_medium|utm_campaign|utm_term|utm_content|fbclid|gclid|msclkid|mc_eid|mc_cid|ref|source|_ga|_gid)=[^&]*").unwrap()
});

static CODE_PATTERNS: Lazy<Vec<Regex>> = Lazy::new(|| {
    vec![
        // JavaScript/TypeScript
        Regex::new(r"(?m)^(import|export|const|let|var|function|class|interface|type|enum)\s").unwrap(),
        // Python
        Regex::new(r"(?m)^(def|class|import|from|async def|@\w+)\s").unwrap(),
        // Rust
        Regex::new(r"(?m)^(fn |use |impl |struct |enum |trait |let mut |pub fn )").unwrap(),
        // Java/C#/Go
        Regex::new(r"(?m)^(public|private|protected|static|void|int|string|bool|func)\s").unwrap(),
        // C/C++
        Regex::new(r#"#include\s*[<"]"#).unwrap(),
        // Shell
        Regex::new(r"(?m)^#!/").unwrap(),
        // Arrow functions and common patterns
        Regex::new(r"=>").unwrap(),
        // Async/await
        Regex::new(r"async\s+function|await\s+").unwrap(),
        // Common brackets patterns with newlines (multi-line code)
        Regex::new(r"\{\s*\n").unwrap(),
        // SQL
        Regex::new(r"(?i)^(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\s").unwrap(),
    ]
});

pub fn detect_type(content: &str) -> ContentType {
    let trimmed = content.trim();

    if trimmed.is_empty() {
        return ContentType::Text;
    }

    // Check URL first
    if URL_REGEX.is_match(trimmed) {
        return ContentType::Url;
    }

    // Check JSON
    if (trimmed.starts_with('{') && trimmed.ends_with('}'))
        || (trimmed.starts_with('[') && trimmed.ends_with(']'))
    {
        if serde_json::from_str::<serde_json::Value>(trimmed).is_ok() {
            return ContentType::Json;
        }
    }

    // Check code patterns
    for pattern in CODE_PATTERNS.iter() {
        if pattern.is_match(trimmed) {
            return ContentType::Code;
        }
    }

    ContentType::Text
}

pub fn detect_language(content: &str) -> Option<String> {
    let trimmed = content.trim();

    // Rust
    if Regex::new(r"(?m)^(fn |use |impl |struct |enum |trait )").unwrap().is_match(trimmed)
        || trimmed.contains("let mut ")
    {
        return Some("rust".to_string());
    }

    // Python
    if Regex::new(r"(?m)^(def |class |import |from .*import )").unwrap().is_match(trimmed)
        || trimmed.contains("elif ") || trimmed.contains("print(")
    {
        return Some("python".to_string());
    }

    // TypeScript (check before JS)
    if Regex::new(r"(:\s*(string|number|boolean|void|any|never|unknown)|interface\s+\w+|<[A-Z]\w*>)").unwrap().is_match(trimmed) {
        return Some("typescript".to_string());
    }

    // JavaScript
    if Regex::new(r"(?m)^(const|let|var|function|class|import|export|async)\s").unwrap().is_match(trimmed)
        || trimmed.contains("require(") || trimmed.contains("module.exports")
    {
        return Some("javascript".to_string());
    }

    // Go
    if Regex::new(r"(?m)^(func|package|import)\s").unwrap().is_match(trimmed)
        || trimmed.contains(":=") || trimmed.contains("fmt.Print")
    {
        return Some("go".to_string());
    }

    // Java/C#
    if Regex::new(r"(?m)^(public|private|protected)\s+(class|void|int|String)").unwrap().is_match(trimmed) {
        if trimmed.contains("namespace ") || trimmed.contains("using System") {
            return Some("csharp".to_string());
        }
        return Some("java".to_string());
    }

    // C/C++
    if Regex::new(r#"#include\s*[<"]"#).unwrap().is_match(trimmed) {
        if trimmed.contains("std::") || trimmed.contains("cout") || trimmed.contains("cin") {
            return Some("cpp".to_string());
        }
        return Some("c".to_string());
    }

    // SQL
    if Regex::new(r"(?i)^(SELECT|INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\s").unwrap().is_match(trimmed) {
        return Some("sql".to_string());
    }

    // Shell
    if Regex::new(r"(?m)^#!/(bin|usr/bin)").unwrap().is_match(trimmed)
        || Regex::new(r"(?m)^\$\s").unwrap().is_match(trimmed)
    {
        return Some("bash".to_string());
    }

    // HTML/XML
    if Regex::new(r"<[a-zA-Z][a-zA-Z0-9]*(\s[^>]*)?>").unwrap().is_match(trimmed) {
        if trimmed.contains("<!DOCTYPE") || trimmed.contains("<html") {
            return Some("html".to_string());
        }
        if trimmed.starts_with("<?xml") {
            return Some("xml".to_string());
        }
    }

    // CSS
    if Regex::new(r"[a-z-]+\s*:\s*[^;]+;").unwrap().is_match(trimmed)
        && (trimmed.contains('{') && trimmed.contains('}'))
    {
        return Some("css".to_string());
    }

    None
}

pub fn format_json(content: &str) -> String {
    match serde_json::from_str::<serde_json::Value>(content.trim()) {
        Ok(value) => serde_json::to_string_pretty(&value).unwrap_or_else(|_| content.to_string()),
        Err(_) => content.to_string(),
    }
}

pub fn clean_url(url_str: &str) -> String {
    let trimmed = url_str.trim();
    match url::Url::parse(trimmed) {
        Ok(mut parsed) => {
            // Remove tracking parameters
            let cleaned_query: Vec<(String, String)> = parsed
                .query_pairs()
                .filter(|(key, _)| {
                    let k = key.to_lowercase();
                    !k.starts_with("utm_")
                        && !["fbclid", "gclid", "msclkid", "mc_eid", "mc_cid",
                              "_ga", "_gid", "ref", "source"].contains(&k.as_str())
                })
                .map(|(k, v)| (k.into_owned(), v.into_owned()))
                .collect();

            if cleaned_query.is_empty() {
                parsed.set_query(None);
            } else {
                let query_string = cleaned_query
                    .iter()
                    .map(|(k, v)| format!("{}={}", k, v))
                    .collect::<Vec<_>>()
                    .join("&");
                parsed.set_query(Some(&query_string));
            }

            // Remove trailing ?
            let result = parsed.to_string();
            result.trim_end_matches('?').to_string()
        }
        Err(_) => {
            // Fallback: use regex to remove UTM params
            let result = UTM_REGEX.replace_all(trimmed, "").to_string();
            result.trim_end_matches('?').trim_end_matches('&').to_string()
        }
    }
}

pub fn extract_domain(url_str: &str) -> Option<String> {
    match url::Url::parse(url_str.trim()) {
        Ok(parsed) => parsed.host_str().map(|h| {
            h.trim_start_matches("www.").to_string()
        }),
        Err(_) => None,
    }
}

pub fn normalize_whitespace(content: &str) -> String {
    // Collapse multiple spaces but preserve newlines
    let mut result = String::with_capacity(content.len());
    let mut prev_space = false;
    let mut prev_newline = false;
    let mut newline_count = 0;

    for ch in content.chars() {
        match ch {
            '\n' => {
                newline_count += 1;
                if newline_count <= 2 {
                    result.push('\n');
                }
                prev_space = false;
                prev_newline = true;
            }
            '\r' => {
                // Skip carriage returns
            }
            '\t' => {
                if !prev_space {
                    result.push(' ');
                    prev_space = true;
                }
                prev_newline = false;
                newline_count = 0;
            }
            ' ' => {
                if !prev_space && !prev_newline {
                    result.push(' ');
                    prev_space = true;
                }
            }
            c => {
                result.push(c);
                prev_space = false;
                prev_newline = false;
                newline_count = 0;
            }
        }
    }

    result.trim().to_string()
}

pub fn generate_preview(content: &str, content_type: &ContentType) -> String {
    let max_len = 80;
    let preview = match content_type {
        ContentType::Code => {
            let first_line = content.lines().find(|l| !l.trim().is_empty()).unwrap_or(content);
            first_line.trim().to_string()
        }
        ContentType::Json => {
            // Try to get first key-value pair
            let flat = content.replace('\n', " ").replace("  ", " ");
            flat.chars().take(max_len).collect::<String>()
        }
        _ => {
            let flat = content.replace('\n', " ");
            flat.trim().chars().take(max_len).collect::<String>()
        }
    };

    if preview.len() >= max_len {
        format!("{}…", &preview[..max_len.saturating_sub(1)])
    } else {
        preview
    }
}
