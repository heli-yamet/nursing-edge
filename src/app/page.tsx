import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { redirectSignedInLearner } from "@/lib/learner-gate";
import { STATUS_SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Med-Surg from class to clinical | The Nursing Edge",
  description:
    "Preview the expanded Nursing Edge platform for Med-Surg questions, lectures, flashcards, dosage calculations, bedside practice, and clinical preparation.",
};

const SAMPLE_FEEDBACK = {
  correctAnswer: "C",
  comparisonOption: "A",
  rationale:
    "The scale changed. Reweighing under the same conditions helps distinguish a measurement difference from a true gain. A confirmed rapid gain can signal retained fluid even when breathing feels unchanged.",
  optionExplanations: {
    A: "Fluid intake and output help assess retention. The balance alone cannot tell you whether switching scales affected today’s reading.",
    B: "A change in ankle swelling adds information about congestion. It does not establish whether the two weights are comparable.",
    D: "Needing more pillows can signal difficulty breathing when lying flat. This symptom helps assess congestion but leaves the scale difference unresolved.",
  },
  states: {
    Correct: {
      Unsure: {
        interpretation:
          "You selected the correct answer while feeling uncertain. The knowledge may be present, but it is not yet fully trusted or easy to retrieve.",
        strengthen:
          "Focus on the decisive cue and why it makes the correct answer safest or best.",
        review:
          "In a Train session, this response would make the question due for Review in 24 hours.",
      },
      Sure: {
        interpretation:
          "You selected the correct answer, but some doubt remained.",
        strengthen:
          "Use the rationale to identify the cue that would make this decision more certain next time.",
        review:
          "In a Train session, this response would make a confirmation question due in 72 hours.",
      },
      Confident: {
        interpretation:
          "Your answer and confidence aligned on this question.",
        strengthen:
          "Use the rationale to confirm the reasoning pattern you can apply again.",
        review:
          "In a Train session, this response would leave the question out of your new Review queue.",
      },
    },
    Incorrect: {
      Unsure: {
        interpretation:
          "You recognized uncertainty, and the answer was incorrect. This response points to a knowledge or reasoning gap that needs reinforcement.",
        strengthen:
          "Use the rationale to identify the missing cue, rule, or clinical connection.",
        review:
          "In a Train session, this response would make the question due for Review in 24 hours.",
      },
      Sure: {
        interpretation:
          "You thought the answer was probably correct, but it was not. An incomplete or mistaken reasoning pattern may be guiding the decision.",
        strengthen:
          "Compare your answer with the correct answer and identify the cue that should change your reasoning.",
        review:
          "In a Train session, this response would make the question due for Review in 24 hours.",
      },
      Confident: {
        interpretation:
          "You strongly believed the answer was correct, but it was not. This is the strongest mismatch between confidence and performance.",
        strengthen:
          "Study the rationale carefully and identify the specific cue or rule that overturns the original choice.",
        review:
          "In a Train session, this response would make the question due for Review in 24 hours.",
      },
    },
  },
} as const;

const LANDING_CSS = `
:root{
  --ink:#142e30;--teal:#086d70;--muted:#526663;--line:#cfdbd7;--paper:#f9faf5;
  --gutter:clamp(22px,5.1vw,80px);--width:1120px;--mast-height:78px;
}
.landing-root *{box-sizing:border-box}
.landing-root{color:var(--ink);font:400 16px/1.55 var(--font-inter),Inter,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.landing-root h1,.landing-root h2,.landing-root h3,.landing-root h4,.landing-root p,.landing-root dl,.landing-root dd,.landing-root ul{margin:0}
.landing-root img{max-width:100%;display:block}
.landing-root button,.landing-root input,.landing-root summary{font:inherit}
.landing-root a{color:inherit}
.landing-root a:focus-visible,.landing-root summary:focus-visible{outline:3px solid var(--teal);outline-offset:5px;border-radius:3px}
.landing-root .skip{position:absolute;z-index:2;transform:translateY(-140%);top:10px;left:14px;background:#fff;padding:10px 16px;color:var(--teal)}
.landing-root .skip:focus{transform:none}
.landing-root .wrap,.landing-root .mast-inner{width:min(var(--width),calc(100% - var(--gutter)*2));margin-inline:auto}
.landing-root .mast{height:var(--mast-height);background:#f8faf6}
.landing-root .mast-inner{align-items:center;display:flex;height:100%;max-width:1310px;width:calc(100% - var(--gutter)*2);justify-content:space-between;gap:16px}
.landing-root .brand{display:inline-flex;align-items:center;gap:9px;font-size:20px;letter-spacing:-.055em;font-weight:730;text-decoration:none;line-height:1}
.landing-root .mast-auth{display:flex;align-items:center;gap:14px;margin-left:auto;flex-shrink:0;font-size:14px;font-weight:620}
.landing-root .mast-auth a{color:var(--teal);text-decoration:none}
.landing-root .mast-auth a:hover{text-decoration:underline}
.landing-root .hero{
  min-height:calc(100vh - var(--mast-height));min-height:calc(100svh - var(--mast-height));
  display:grid;place-items:center;padding:clamp(44px,6vh,85px) var(--gutter) clamp(72px,11vh,136px);text-align:center;
  background:radial-gradient(ellipse at 49% 122%,#d8eee7 0%,#e3f1ea 26%,rgba(237,245,238,.76) 53%,transparent 81%),#f8faf6;
  border-bottom:1px solid #dbe8df;
}
.landing-root .hero-group{width:100%;max-width:1075px}
.landing-root .hero h1{font-size:clamp(52px,5.95vw,91px);line-height:1.035;letter-spacing:-.054em;font-weight:635;text-wrap:balance}
.landing-root .hero h1 span{display:block;color:#075f61}
.landing-root .hero-lead{font-size:clamp(17px,1.48vw,21px);color:#405653;line-height:1.55;letter-spacing:-.018em;max-width:652px;margin:24px auto 32px;text-wrap:pretty}
.landing-root .block{padding:clamp(65px,7.5vw,115px) 0}
.landing-root h2{font-size:clamp(36px,4.1vw,60px);line-height:1.05;letter-spacing:-.063em;font-weight:625;text-wrap:balance}
.landing-root .section-label,.landing-root .example-label{font-size:13px;font-weight:660;letter-spacing:.015em;line-height:1.4;color:var(--teal)}
.landing-root .section-label{margin-bottom:17px;display:flex;align-items:center;gap:10px}
.landing-root .section-label::before{content:"";width:22px;height:2px;background:#65a69a}
.landing-root .section-lead{color:var(--muted);margin-top:20px;font-size:clamp(16px,1.4vw,19px);line-height:1.55;letter-spacing:-.013em;text-wrap:pretty}
.landing-root .teaching-layout,.landing-root .topics-layout,.landing-root .faq-layout{display:grid;align-items:center;gap:clamp(40px,8vw,132px)}
.landing-root .teaching{background:#f5f6ef;border-block:1px solid #e8ebe2}
.landing-root .teaching-layout{grid-template-columns:.83fr 1.17fr;gap:clamp(40px,7.3vw,110px)}
.landing-root .study-photo{display:block;height:clamp(355px,30vw,450px);overflow:hidden;border-radius:18px;position:relative}
.landing-root .study-photo img{width:100%;height:100%;object-fit:cover;object-position:47% 36%}
.landing-root .teaching-copy h2{max-width:520px}
.landing-root .teaching-example{margin-top:23px}
.landing-root .teaching-example ul,.landing-root .topic-list{list-style:none;padding:0}
.landing-root .teaching-example li{display:grid;grid-template-columns:88px 1fr;gap:12px;padding:12px 0;border-bottom:1px solid #d4ded5;align-items:start}
.landing-root .teaching-example li:first-child{margin-top:9px;border-top:1px solid #d4ded5}
.landing-root .teaching-example li span{font-size:14px;font-weight:660;color:#224b48}
.landing-root .teaching-example li p{font-size:15px;color:#495d57}
.landing-root .teaching-example strong{color:var(--ink);font-weight:640}
.landing-root .demo{background:#f5faf8}
.landing-root .center-intro{max-width:740px;margin:0 auto 32px;text-align:center}
.landing-root .center-intro .section-label{justify-content:center}
.landing-root .center-intro .section-lead{margin-top:15px}
.landing-root .topics{background:#fff;border-bottom:1px solid var(--line)}
.landing-root .topics-layout{grid-template-columns:.75fr 1.25fr;align-items:start}
.landing-root .topic-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:25px}
.landing-root .topic-list li{position:relative;padding:14px 0 14px 22px;border-top:1px solid var(--line);font-size:15px;line-height:1.4;font-weight:540;letter-spacing:-.02em}
.landing-root .topic-list li::before{content:"";position:absolute;left:1px;top:19px;width:8px;height:4px;border-left:2px solid #21857c;border-bottom:2px solid #21857c;transform:rotate(-45deg)}
.landing-root .faq-layout{grid-template-columns:.78fr 1.22fr;align-items:start}
.landing-root .faq-list details{border-bottom:1px solid var(--line)}
.landing-root .faq-list details:first-child{border-top:1px solid var(--line)}
.landing-root .faq-list summary{font-size:17px;font-weight:620;line-height:1.42;letter-spacing:-.023em;list-style:none;cursor:pointer;position:relative;padding:18px 33px 18px 0}
.landing-root .faq-list summary::-webkit-details-marker{display:none}
.landing-root .faq-list summary::after{position:absolute;right:3px;top:18px;content:"+";font-size:19px;line-height:1.3;font-weight:500;color:var(--teal)}
.landing-root .faq-list details[open] summary::after{content:"−"}
.landing-root .faq-list p{font-size:15px;color:var(--muted);padding-bottom:20px;max-width:60ch}
.landing-root .closing{background:#e3f1eb;border-block:1px solid #d4e5dc;text-align:center;padding:clamp(68px,8vw,120px) 0}
.landing-root .close-group>p{color:#435e56;margin:16px auto 27px;font-size:17px}
.landing-root .foot{background:#f8faf6}
.landing-root .foot-inner{display:flex;justify-content:space-between;align-items:center;gap:16px;padding-block:23px;flex-wrap:wrap}
.landing-root .foot .brand{font-size:16px}
.landing-root .foot-inner>span{font-size:12px;font-weight:540;color:var(--muted)}
.landing-root .platform{background:#fff}
.landing-root .platform-heading{margin-bottom:clamp(24px,3.2vw,43px)}
.landing-root .platform-heading .section-lead{max-width:61ch}
.landing-root .platform-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.landing-root .platform-area{padding:clamp(23px,2.7vw,37px);border:1px solid #d5e1da;border-radius:14px;background:#f5f9f6}
.landing-root .platform-area:nth-child(2){background:#f7f7f0;border-color:#dedfd2}
.landing-root .platform-area:nth-child(3){background:#f9f8f2;border-color:#e3e0d4}
.landing-root .platform-area:nth-child(4){background:#eff7f4;border-color:#d1e2db}
.landing-root .platform-area h3{font-size:clamp(22px,2.3vw,29px);letter-spacing:-.044em;line-height:1.18;font-weight:650}
.landing-root .platform-area p{margin-top:10px;color:var(--muted);font-size:16px;line-height:1.58}
.landing-root .platform-area strong{color:#2a4e48;font-weight:620}
.landing-root .trial-form{width:min(100%,532px);margin:0 auto}
.landing-root .trial-fields{display:flex;align-items:stretch;gap:8px}
.landing-root .trial-email-label{display:flex;align-items:center;position:relative;flex:1;min-width:0}
.landing-root .trial-visually-hidden{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.landing-root .trial-envelope{position:absolute;left:17px;z-index:1;color:#597572;pointer-events:none}
.landing-root .trial-email-label input{box-sizing:border-box;display:block;width:100%;min-height:54px;margin:0;padding:12px 12px 12px 47px;border:1px solid #b4c9c3;border-radius:10px;background:#fff;color:#3e5553;font:inherit;font-size:16px;line-height:1.3;box-shadow:0 2px 3px rgba(21,54,42,.035)}
.landing-root .trial-button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:11px;min-height:54px;padding:14px 21px;border:1px solid #08696c;border-radius:10px;background:var(--teal,#086d70);color:#fff;cursor:pointer;white-space:nowrap;font:inherit;font-weight:650;font-size:15px;line-height:1.3;box-shadow:0 2px 4px rgba(17,63,56,.12);text-decoration:none}
.landing-root .trial-button:hover{background:#07585c}
.landing-root .trial-button:active{background:#074c4e}
.landing-root .trial-button:focus-visible,.landing-root .trial-email-label input:focus-visible{outline:3px solid #078285;outline-offset:4px}
.landing-root .trial-form .trial-preview-note{margin:11px 0 0;color:var(--muted,#526663);font-size:12px;font-weight:450;line-height:1.5;text-align:center}
.landing-root .section-intro{max-width:455px}
.landing-root .example-sample{--ex-ink:#153435;--ex-body:#394f50;--ex-teal:#0b696c;--ex-rule:#d2dfdb;--ex-pale:#edf6f0;max-width:760px;margin-inline:auto;overflow:hidden;color:var(--ex-ink);text-align:left;background:#fff;border:1px solid var(--ex-rule);border-radius:19px;box-shadow:0 10px 30px rgb(24 56 47/5%)}
.landing-root .example-sample [hidden]{display:none!important}
.landing-root .example-sample button,.landing-root .example-sample input{font:inherit}
.landing-root .example-sample fieldset{margin:0;padding:0;border:0;min-width:0}
.landing-root .example-sample legend{float:none;width:100%;padding:0}
.landing-root .ex-top{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px clamp(16px,3.2vw,32px);border-bottom:1px solid var(--ex-rule);background:#f0f6f2;font-size:.84rem;line-height:1.4}
.landing-root .ex-category{display:inline-flex;align-items:center;gap:9px;font-weight:700}
.landing-root .ex-count{text-align:right;color:#506866;font-size:.76rem}
.landing-root .ex-body{padding:clamp(18px,4vw,34px)}
.landing-root .example-sample .ex-case,.landing-root .example-sample .ex-rationale,.landing-root .ex-comparison p,.landing-root .ex-details p,.landing-root .ex-details dd{margin:0;color:var(--ex-body);font-size:.99rem;line-height:1.65}
.landing-root .example-sample .ex-question{margin:16px 0 12px;color:var(--ex-ink);font-size:clamp(1.16rem,2vw,1.48rem);font-weight:660;letter-spacing:-.035em;line-height:1.28}
.landing-root .ex-answers{display:grid;gap:7px}
.landing-root .ex-answer{position:relative;display:flex;align-items:center;gap:11px;min-height:44px;padding:9px 14px;border:1px solid var(--ex-rule);border-radius:8px;cursor:pointer;font-size:.94rem;line-height:1.4;color:var(--ex-ink)}
.landing-root .ex-answer input,.landing-root .ex-pills input{opacity:0;position:absolute;width:1px;height:1px;margin:0}
.landing-root .ex-letter{display:grid;place-items:center;width:25px;height:25px;flex:none;border-radius:50%;border:1px solid var(--ex-rule);color:#48615f;font-size:.74rem;font-weight:700}
.landing-root .ex-answer:has(input:checked){background:var(--ex-pale);border-color:var(--ex-teal);box-shadow:inset 0 0 0 1px var(--ex-teal)}
.landing-root .ex-answer input:checked+.ex-letter{background:var(--ex-teal);border-color:var(--ex-teal);color:#fff}
.landing-root .example-sample .ex-hint,.landing-root .example-sample .ex-error{margin:12px 0 0;color:#556965;line-height:1.45;font-size:.82rem}
.landing-root .example-sample .ex-error{color:#8b2727}
.landing-root .ex-controls{display:flex;align-items:flex-end;justify-content:space-between;flex-wrap:wrap;gap:12px 16px;margin-top:18px}
.landing-root .ex-controls legend{margin-bottom:6px;font-size:.85rem;color:var(--ex-ink);font-weight:650}
.landing-root .ex-pills{display:flex;gap:6px;flex-wrap:wrap}
.landing-root .ex-pills label{position:relative;cursor:pointer}
.landing-root .ex-pills span{display:grid;place-items:center;min-height:42px;padding:7px 13px;border:1px solid var(--ex-rule);border-radius:7px;color:var(--ex-body);font-size:.87rem}
.landing-root .ex-pills input:checked+span{background:var(--ex-pale);color:var(--ex-teal);border-color:var(--ex-teal);box-shadow:inset 0 0 0 1px var(--ex-teal)}
.landing-root .ex-submit{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:44px;padding:9px 16px;border:0;border-radius:8px;cursor:pointer;background:var(--ex-teal);color:#fff;font-size:.88rem;font-weight:650}
.landing-root .ex-submit:disabled{background:#e5eae6;color:#53645f;cursor:default}
.landing-root .example-sample .ex-result{margin:0;color:var(--ex-teal);font-size:.8rem;font-weight:700}
.landing-root .example-sample .ex-correct{margin:8px 0 9px}
.landing-root .ex-comparison{margin:17px 0;padding:13px 16px;border-left:3px solid #7cae9c;border-radius:0 6px 6px 0;background:var(--ex-pale)}
.landing-root .ex-comparison h4{margin:0 0 4px;color:var(--ex-ink);font-size:.9rem;line-height:1.4}
.landing-root .ex-details{border-top:1px solid var(--ex-rule)}
.landing-root .ex-details summary{padding:12px 0;cursor:pointer;color:var(--ex-ink);font-size:.91rem;font-weight:650;line-height:1.4}
.landing-root .ex-details p+p,.landing-root .ex-details dt:not(:first-child){margin-top:6px}
.landing-root .ex-details dl{margin:0}
.landing-root .ex-details dd,.landing-root .ex-details p{font-size:.9rem}
.landing-root .ex-details dt{font-weight:650;font-size:.9rem}
.landing-root .ex-details[open]{padding-bottom:13px}
.landing-root .ex-reset{display:inline-flex;align-items:center;gap:7px;min-height:44px;margin-top:5px;padding:3px 0;color:var(--ex-teal);background:transparent;border:0;cursor:pointer;font-size:.88rem;font-weight:650}
@media(max-width:820px){
 .landing-root .topics-layout,.landing-root .faq-layout{grid-template-columns:1fr;gap:28px}
 .landing-root .section-intro{max-width:580px}
 .landing-root .teaching-layout{gap:27px;grid-template-columns:.74fr 1.26fr}
 .landing-root .study-photo{height:390px}
}
@media(max-width:640px){
 .landing-root .platform-grid{grid-template-columns:minmax(0,1fr);gap:12px}
 .landing-root .platform-area{padding:22px}
 .landing-root .platform-area p{font-size:15px}
}
@media(max-width:600px){
 .landing-root{--mast-height:64px;--gutter:22px}
 .landing-root .brand{font-size:17px;gap:7px}
 .landing-root .hero{padding:32px var(--gutter) 66px}
 .landing-root .hero h1{font-size:clamp(42px,9.7vw,57px);letter-spacing:-.048em;line-height:1.055}
 .landing-root .hero-lead{font-size:16px;margin:19px auto 24px;max-width:39ch;line-height:1.55;text-wrap:balance}
 .landing-root .block{padding:62px 0}
 .landing-root h2{font-size:37px}
 .landing-root .section-label{margin-bottom:13px;font-size:12px}
 .landing-root .section-lead{margin-top:14px}
 .landing-root .teaching-layout{grid-template-columns:1fr;gap:22px}
 .landing-root .teaching-copy{grid-row:1}
 .landing-root .study-photo{height:225px;max-width:100%}
 .landing-root .study-photo img{object-position:50% 34%}
 .landing-root .teaching-example li{grid-template-columns:75px 1fr;gap:8px}
 .landing-root .topic-list{grid-template-columns:1fr;gap:0}
 .landing-root .topic-list li{padding-block:11px}
 .landing-root .topic-list li::before{top:16px}
 .landing-root .center-intro{margin-bottom:24px}
 .landing-root .closing{padding-block:67px}
 .landing-root .foot-inner>span{font-size:11px}
}
@media(max-width:510px){
 .landing-root .trial-fields{flex-direction:column;gap:8px}
 .landing-root .trial-email-label input,.landing-root .trial-button{min-height:52px}
 .landing-root .trial-form{max-width:372px}
}
`;

const EXAMPLE_SCRIPT = `
(function(){
  const content = ${JSON.stringify(SAMPLE_FEEDBACK)};
  const form = document.getElementById("example-form");
  if (!form) return;
  const byId = (id) => document.getElementById("example-" + id);
  const controls = byId("controls");
  const confidence = byId("confidence");
  const submit = byId("submit");
  const answers = byId("answers");
  const feedback = byId("feedback");
  const error = byId("error");
  const optionLabels = new Map(Array.from(answers.querySelectorAll("label"), (label) => [
    label.querySelector("input").value,
    label.querySelector(".ex-answer-text").textContent,
  ]));
  let busy = false;
  function syncControls() {
    const answered = Boolean(form.elements.answer.value);
    controls.hidden = !answered;
    byId("hint").hidden = answered;
    confidence.disabled = !answered;
    submit.disabled = busy || !answered || !form.elements.confidence.value;
  }
  form.addEventListener("change", (event) => {
    error.hidden = true;
    if (event.target.name === "answer") {
      for (const choice of confidence.querySelectorAll("input")) choice.checked = false;
    }
    syncControls();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    const answer = form.elements.answer.value;
    const certainty = form.elements.confidence.value;
    if (!answer || !certainty) return;
    busy = true;
    answers.disabled = true;
    confidence.disabled = true;
    submit.disabled = true;
    error.hidden = true;
    try {
      const correct = content.correctAnswer;
      const result = answer === correct ? "Correct" : "Incorrect";
      const state = content.states[result][certainty];
      const comparison = answer === correct ? content.comparisonOption : answer;
      byId("result").textContent = result + " · Marked " + certainty;
      byId("correct").textContent = correct + ". " + optionLabels.get(correct);
      byId("rationale").textContent = content.rationale;
      byId("compare-title").textContent =
        (answer === correct ? "Compare with " : "Your choice · ") +
        comparison +
        ". " +
        optionLabels.get(comparison);
      byId("compare-copy").textContent = content.optionExplanations[comparison];
      byId("interpretation").textContent = state.interpretation;
      byId("strengthen").textContent = state.strengthen;
      byId("routing").textContent = state.review;
      const others = byId("other-list");
      others.replaceChildren();
      for (const [letter, label] of optionLabels) {
        if (letter === correct || letter === comparison) continue;
        const heading = document.createElement("dt");
        const explanation = document.createElement("dd");
        heading.textContent = letter + ". " + label;
        explanation.textContent = content.optionExplanations[letter];
        others.append(heading, explanation);
      }
      form.hidden = true;
      feedback.hidden = false;
      byId("correct").focus();
    } catch {
      error.textContent = "The explanation couldn’t load. Try again.";
      error.hidden = false;
      answers.disabled = false;
    } finally {
      busy = false;
      if (!form.hidden) syncControls();
    }
  });
  byId("reset").addEventListener("click", () => {
    form.reset();
    answers.disabled = false;
    byId("review").open = false;
    byId("alternatives").open = false;
    feedback.hidden = true;
    form.hidden = false;
    error.hidden = true;
    syncControls();
    byId("question").focus();
  });
  syncControls();
})();
`;

export default async function Home() {
  await redirectSignedInLearner();

  return (
    <div className="landing-root flex w-full flex-1 flex-col">
      <style dangerouslySetInnerHTML={{ __html: LANDING_CSS }} />
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="mast">
        <div className="mast-inner">
          <Link href="#top" className="brand" aria-label="The Nursing Edge, top of page">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/pulse.svg" width={35} height={35} alt="" />
            <span>The Nursing Edge</span>
          </Link>
          <nav className="mast-auth" aria-label="Account">
            <Link href="/sign-in">Sign in</Link>
            <Link href="/register">Create account</Link>
          </nav>
        </div>
      </header>
      <main id="main" className="flex flex-1 flex-col">
        <section className="hero opening" aria-labelledby="hero-title" id="top">
          <div className="hero-group">
            <h1 id="hero-title">
              Bring what you study <span>to the bedside.</span>
            </h1>
            <p className="hero-lead">
              A Med-Surg platform for nursing students to work through questions,
              practice dosage calculations, and rehearse bedside decisions before
              clinical.
            </p>
            <div className="trial-form" aria-label="Free trial signup preview">
              <div className="trial-fields">
                <label className="trial-email-label" htmlFor="hero-email">
                  <span className="trial-visually-hidden">Email address</span>
                  <svg
                    className="trial-envelope"
                    width="19"
                    height="19"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="5" width="18" height="14" rx="2.5" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                  <input
                    id="hero-email"
                    type="email"
                    defaultValue="student@example.com"
                    readOnly
                    autoComplete="off"
                    aria-describedby="hero-preview-note"
                  />
                </label>
                <Link href="/request-access" className="trial-button">
                  Start your free trial
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4.5 12h14m-6-6 6 6-6 6" />
                  </svg>
                </Link>
              </div>
              <p className="trial-preview-note" id="hero-preview-note">
                Preview only · Uses a sample email.
              </p>
            </div>
          </div>
        </section>
        <div className="page-body">
          <section className="platform block" aria-labelledby="platform-title">
            <div className="wrap">
              <header className="platform-heading">
                <p className="section-label">Inside the planned platform</p>
                <h2 id="platform-title">What do you want to work on?</h2>
                <p className="section-lead">
                  A score tells you whether you got a question right. Here you can
                  study why the answer fits, then rehearse what you would do at the
                  bedside.
                </p>
              </header>
              <div className="platform-grid">
                <article className="platform-area">
                  <h3>Train &amp; Review</h3>
                  <p>
                    Answer a Med-Surg question and rate your confidence. See why one
                    action fits the patient better than the alternatives. Your answer
                    and confidence guide what comes back in Review.
                  </p>
                </article>
                <article className="platform-area">
                  <h3>Study Library</h3>
                  <p>
                    Learn a topic through <strong>Lectures</strong>, recall it with{" "}
                    <strong>Flashcards</strong>, or follow a patient through{" "}
                    <strong>Unfolding Cases</strong>.
                  </p>
                  <p>
                    In <strong>Med Math</strong>, use simulated medication labels to
                    set up a dosage calculation, then try one independently.
                  </p>
                </article>
                <article className="platform-area">
                  <h3>Practice Library</h3>
                  <p>
                    Prioritize care in <strong>First Hour</strong>, decide what
                    belongs in a <strong>Bedside Handoff</strong>, and rehearse
                    discharge teaching or what to reassess after a medication.
                  </p>
                </article>
                <article className="platform-area">
                  <h3>Clinical Readiness</h3>
                  <p>
                    Prepare for your first shift with{" "}
                    <strong>Clinical Walkthrough</strong>. Choose a question to bring
                    to report in <strong>Unit Briefings</strong>, or connect a rhythm
                    strip to bedside findings in{" "}
                    <strong>Rhythms to Code Blue</strong>.
                  </p>
                </article>
              </div>
            </div>
          </section>
          <section className="teaching block" aria-labelledby="teaching-title">
            <div className="wrap teaching-layout">
              <div className="study-photo">
                <Image
                  src="/images/practice-hero.webp"
                  alt="A student in teal scrubs working on a laptop in a nursing skills lab."
                  width={1080}
                  height={1350}
                  className="h-full w-full object-cover object-[47%_36%]"
                  sizes="(max-width: 600px) 100vw, 40vw"
                  priority
                />
              </div>
              <div className="teaching-copy">
                <p className="section-label">How Train &amp; Review help you study</p>
                <h2 id="teaching-title">Know what to revisit tomorrow.</h2>
                <p className="section-lead">
                  We built Nursing Edge to teach the reasoning behind a nursing
                  decision. Getting the answer right is where that teaching starts.
                </p>
                <div className="teaching-example">
                  <p className="example-label">
                    One correct answer, two different next steps
                  </p>
                  <ul>
                    <li>
                      <span>Unsure</span>
                      <p>
                        The question returns in <strong>24 hours</strong> so you can
                        work through the cue again.
                      </p>
                    </li>
                    <li>
                      <span>Confident</span>
                      <p>
                        The question stays out of your new Review queue so you can
                        spend that time on other decisions.
                      </p>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </section>
          <section className="demo block" aria-labelledby="demo-title">
            <div className="wrap">
              <div className="center-intro">
                <p className="section-label">Try one Med-Surg question</p>
                <h2 id="demo-title">Which patient cue matters?</h2>
                <p className="section-lead">
                  Make one decision, rate your confidence, and see the reasoning.
                </p>
              </div>
              <article className="example-sample" aria-labelledby="example-unit">
                <header className="ex-top">
                  <span className="ex-category" id="example-unit">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/pulse.svg" alt="" width={25} height={25} />
                    Cardiovascular &amp; Perfusion
                  </span>
                  <span className="ex-count">Sample question</span>
                </header>
                <div className="ex-body">
                  <form id="example-form" autoComplete="off">
                    <p id="example-case" className="ex-case">
                      Yesterday, a patient with heart failure weighed 74.0 kg on a
                      standing scale. This morning the bed scale reads 75.4 kg. Both
                      weights were taken after voiding and before breakfast. The
                      patient walks independently and reports no change in breathing.
                    </p>
                    <fieldset id="example-answers" aria-describedby="example-case">
                      <legend className="ex-question" id="example-question" tabIndex={-1}>
                        Which check best clarifies the apparent gain?
                      </legend>
                      <div className="ex-answers">
                        <label className="ex-answer">
                          <input type="radio" name="answer" value="A" required />
                          <span className="ex-letter" aria-hidden="true">
                            A
                          </span>
                          <span className="ex-answer-text">
                            Review the past day’s fluid balance.
                          </span>
                        </label>
                        <label className="ex-answer">
                          <input type="radio" name="answer" value="B" required />
                          <span className="ex-letter" aria-hidden="true">
                            B
                          </span>
                          <span className="ex-answer-text">
                            Compare ankle swelling with yesterday’s assessment.
                          </span>
                        </label>
                        <label className="ex-answer">
                          <input type="radio" name="answer" value="C" required />
                          <span className="ex-letter" aria-hidden="true">
                            C
                          </span>
                          <span className="ex-answer-text">
                            Repeat the weight on yesterday’s standing scale.
                          </span>
                        </label>
                        <label className="ex-answer">
                          <input type="radio" name="answer" value="D" required />
                          <span className="ex-letter" aria-hidden="true">
                            D
                          </span>
                          <span className="ex-answer-text">
                            Ask about needing extra pillows last night.
                          </span>
                        </label>
                      </div>
                    </fieldset>
                    <p className="ex-hint" id="example-hint">
                      Choose an answer, then rate your confidence.
                    </p>
                    <div className="ex-controls" id="example-controls" hidden>
                      <fieldset id="example-confidence" disabled>
                        <legend>How sure are you?</legend>
                        <div className="ex-pills">
                          <label>
                            <input type="radio" name="confidence" value="Unsure" required />
                            <span>Unsure</span>
                          </label>
                          <label>
                            <input type="radio" name="confidence" value="Sure" required />
                            <span>Sure</span>
                          </label>
                          <label>
                            <input
                              type="radio"
                              name="confidence"
                              value="Confident"
                              required
                            />
                            <span>Confident</span>
                          </label>
                        </div>
                      </fieldset>
                      <button
                        type="submit"
                        id="example-submit"
                        className="ex-submit"
                        disabled
                      >
                        See the reasoning <span aria-hidden="true">→</span>
                      </button>
                    </div>
                    <p id="example-error" className="ex-error" role="alert" hidden />
                  </form>
                  <div id="example-feedback" hidden>
                    <p className="ex-result" id="example-result" />
                    <h3 className="ex-question ex-correct" id="example-correct" tabIndex={-1} />
                    <p className="ex-rationale" id="example-rationale" />
                    <div className="ex-comparison">
                      <h4 id="example-compare-title" />
                      <p id="example-compare-copy" />
                    </div>
                    <details className="ex-details" id="example-review">
                      <summary>Your confidence and Review</summary>
                      <p id="example-interpretation" />
                      <p id="example-strengthen" />
                      <p id="example-routing" />
                    </details>
                    <details className="ex-details" id="example-alternatives">
                      <summary>Explore the other choices</summary>
                      <dl id="example-other-list" />
                    </details>
                    <button type="button" id="example-reset" className="ex-reset">
                      <span aria-hidden="true">↺</span> Try the question again
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </section>
          <section className="topics block" aria-labelledby="topics-title">
            <div className="wrap topics-layout">
              <div className="section-intro">
                <p className="section-label">Med-Surg question coverage</p>
                <h2 id="topics-title">Eight topics in Train.</h2>
                <p className="section-lead">
                  Choose a focused set of 10, 25, or 50 questions on the topic
                  you’re studying, or mix questions from all eight.
                </p>
              </div>
              <ul className="topic-list">
                <li>Cardiovascular &amp; Perfusion</li>
                <li>Respiratory &amp; Ventilation</li>
                <li>Neurologic &amp; Neurocritical Care</li>
                <li>Renal, Endocrine &amp; Metabolic</li>
                <li>GI, Hepatic &amp; Nutrition</li>
                <li>Infection, Sepsis, Immune &amp; Coagulation</li>
                <li>Hematology &amp; Oxygen Delivery</li>
                <li>Nursing Management, Safety &amp; Professional Practice</li>
              </ul>
            </div>
          </section>
          <section className="faq block" aria-labelledby="faq-title">
            <div className="wrap faq-layout">
              <h2 id="faq-title">Common questions.</h2>
              <div className="faq-list">
                <details>
                  <summary>Who is Nursing Edge for?</summary>
                  <p>
                    Nursing students preparing for Med-Surg coursework, medication
                    calculations, and clinical rotations.
                  </p>
                </details>
                <details>
                  <summary>How would I practice medication calculations?</summary>
                  <p>
                    Open Med Math in the Study Library. You can work through a guided
                    setup, try problems on your own, and see worked answers after
                    submitting a practice test.
                  </p>
                </details>
                <details>
                  <summary>How would the seven-day trial work?</summary>
                  <p>
                    The proposed signup starts with your email, then takes you to a
                    separate account setup step. The seven-day trial would convert to
                    paid billing. The price, first charge date, and cancellation terms
                    still need confirmation. This preview uses a sample email and does
                    not enroll or charge you.
                  </p>
                </details>
              </div>
            </div>
          </section>
          <section className="closing" aria-labelledby="close-title">
            <div className="wrap close-group">
              <h2 id="close-title">
                Prepare for your
                <br />
                next clinical day.
              </h2>
              <p>
                Study the topic, work through a calculation, and practice explaining
                your next move.
              </p>
              <div className="trial-form" aria-label="Free trial signup preview">
                <div className="trial-fields">
                  <label className="trial-email-label" htmlFor="close-email">
                    <span className="trial-visually-hidden">Email address</span>
                    <svg
                      className="trial-envelope"
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="3" y="5" width="18" height="14" rx="2.5" />
                      <path d="m4 7 8 6 8-6" />
                    </svg>
                    <input
                      id="close-email"
                      type="email"
                      defaultValue="student@example.com"
                      readOnly
                      autoComplete="off"
                      aria-describedby="close-preview-note"
                    />
                  </label>
                  <Link href="/request-access" className="trial-button">
                    Start your free trial
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4.5 12h14m-6-6 6 6-6 6" />
                    </svg>
                  </Link>
                </div>
                <p className="trial-preview-note" id="close-preview-note">
                  Preview only · Uses a sample email.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
      <footer className="foot">
        <div className="wrap foot-inner">
          <Link href="#top" className="brand" aria-label="The Nursing Edge, back to top">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/pulse.svg" width={28} height={28} alt="" />
            <span>The Nursing Edge</span>
          </Link>
          <span>
            Med-Surg learning &amp; clinical preparation
            {STATUS_SITE_URL ? (
              <>
                {" · "}
                <a href={STATUS_SITE_URL} className="underline">
                  Status
                </a>
              </>
            ) : null}
          </span>
        </div>
      </footer>
      <Script
        id="landing-example"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: EXAMPLE_SCRIPT }}
      />
    </div>
  );
}