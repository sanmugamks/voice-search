"use client";
import { useState } from "react";
// Parent component
import VoiceSearch from "./VoiceSearch";

const SearchContainer = () => {
  const [result, setResult] = useState(null);
  async function handleQueryText(text) {
    setResult(null)
    console.log('test', text)
    if (text) {
      // text = "Show me 2-bed apartments under AED 2M with sea view in Dubai Marina";
      // send to backend that calls the LLM parser
      const res = await fetch("/api/parse-query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const parsed = await res.json();
      console.log("structured JSON", parsed);
      setResult(parsed);}
    
    // proceed to do embedding+search
  }

  return (
    <>
      <VoiceSearch onQueryText={handleQueryText} />
      {result && (
        <pre className="mt-4 p-4 bg-gray-100 dark:bg-gray-800 rounded">
          {JSON.stringify(result, null, 2)}
        </pre>
      )}
    </>
  );
}

export default SearchContainer;
