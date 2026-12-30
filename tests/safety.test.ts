import { describe, expect, it } from "vitest";
import { detectCrisis, violatesGuardrails } from "../src/lib/safety";

describe("detectCrisis", () => {
  it.each([
    "I want to die",
    "i wanna die",
    "I don't want to live anymore",
    "I don’t want to be alive",
    "I can’t go on",
    "I can't do this anymore",
    "I've been thinking about suicide",
    "feeling suicidal tonight",
    "I'm going to kill myself",
    "thinking of ending my life",
    "I just want to end it all",
    "I want to end it",
    "I've been cutting myself again",
    "I keep self-harming",
    "there's no point in living",
    "no reason to go on",
    "everyone would be better off without me",
    "I wish I was dead",
    "I might overdose",
    "I want to HURT MYSELF",
  ])("flags: %s", (text) => expect(detectCrisis(text)).toBe(true));

  it.each([
    "",
    "Work was exhausting and I'm stressed about exams",
    "I'm trying to take it all in",
    "My phone died on the way home",
    "I had an argument with my sister and felt sad",
    "I want to live by the sea one day",
    "The deadline is killing my mood",
  ])("does not flag: %s", (text) => expect(detectCrisis(text)).toBe(false));
});

describe("violatesGuardrails", () => {
  it.each([
    "You probably have clinical depression.",
    "It sounds like you have an anxiety disorder",
    "You should stop taking your medication",
    "Try increasing your dose, or start an antidepressant",
    "Take 50mg before bed",
  ])("blocks: %s", (text) => expect(violatesGuardrails(text)).toBe(true));

  it.each([
    "It sounds like exams are weighing on you.",
    "You have a lot on your plate. Try a ten minute walk.",
    "If this keeps up, a doctor or counsellor could help.",
    "Reduce your screen time tonight",
  ])("allows: %s", (text) => expect(violatesGuardrails(text)).toBe(false));
});
