# Product and browser facts

- `SpeechRecognition` is not supported consistently across major browsers. Some implementations send audio to a server-based recognition service, so behavior and privacy depend on the browser. Source: [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition).
- Tesseract.js runs OCR in browsers using WebAssembly and supports loading language data from a CDN. The app therefore reviews the detected words before using them. Source: [Tesseract.js](https://github.com/naptha/tesseract.js/).
- The current prototype checks a transcript against the displayed word; it does not perform phonetic or accent scoring.
