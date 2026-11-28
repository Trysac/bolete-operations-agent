import { describe, expect, it } from "vitest";
import { speechRecognitionCtor, transcriptOf } from "@/lib/speech";

describe("voice answers for Myko", () => {
  it("finds the standard or webkit-prefixed recognizer", () => {
    class Rec {}
    expect(speechRecognitionCtor({ SpeechRecognition: Rec })).toBe(Rec);
    expect(speechRecognitionCtor({ webkitSpeechRecognition: Rec })).toBe(Rec);
  });
  it("reports no support when the browser has none (button stays hidden)", () => {
    expect(speechRecognitionCtor({})).toBeUndefined();
    expect(speechRecognitionCtor(undefined)).toBeUndefined();
    expect(speechRecognitionCtor({ SpeechRecognition: "x" })).toBeUndefined();
  });
  it("joins partial results into one answer", () => {
    expect(
      transcriptOf([[{ transcript: "Vendo abarrotes " }], [{ transcript: " al por mayor" }]]),
    ).toBe("Vendo abarrotes al por mayor");
  });
});
