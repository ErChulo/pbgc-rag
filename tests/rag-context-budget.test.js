'use strict';
// P1-5: maximum RAG context fits the pinned 2,048-token Qwen context. The
// maxima used to allow 12,000 context characters with 512 output tokens,
// about 3,695 tokens, so a max-cap call failed with CONTEXT_LIMIT.
const {test}=require('node:test'),assert=require('node:assert/strict');
const {answerQuestion,RAG_LIMITS}=require('../assets/rag.js');
const HASH='a'.repeat(64);
const SENTENCE='The plan describes the normal retirement age for participants under the plan benefit provisions as 65.';
// local-llm.js pins the Qwen context at 2,048 tokens by default and refuses
// with CONTEXT_LIMIT when prompt tokens + output tokens + 8 exceed it.
// The chat template adds about 190 characters of system text and markup.
// One token per three characters is a conservative planning estimate for
// Qwen on English prose mixed with JSON labels: the tokenizer averages
// about four characters per token on prose, and numbers and JSON punctuation
// tokenize denser than prose.
const PINNED_CONTEXT_TOKENS=2048,CHATML_CHARACTERS=190,CHARS_PER_TOKEN=3;
function budgetProvider(){
  return{id:'MOCK-context-budget',generate:async request=>{
    const tokens=Math.ceil((request.prompt.length+CHATML_CHARACTERS)/CHARS_PER_TOKEN);
    if(tokens+request.maxTokens+8>PINNED_CONTEXT_TOKENS){
      const error=Error('Prompt and output budget exceed the selected context. Reduce the evidence or output length.');
      error.name='LocalLlmError';error.code='CONTEXT_LIMIT';throw error;
    }
    return JSON.stringify({status:'answered',claims:[{text:SENTENCE,citations:[{label:'C1',quote:SENTENCE}]}]});
  }};
}
function chunk(id,text){return{id,text,sourceId:'source-'+id,sourceName:'synthetic-'+id+'.txt',sourceHash:HASH,locators:[{type:'text-line',line:1}],recordIndices:[0]};}
function filler(target){
  const sentence='The plan describes the retirement benefit provisions for participants under the plan. ';
  let text=SENTENCE+' ';
  while(text.length+sentence.length<=target)text+=sentence;
  return text.slice(0,target);
}
function corpus(){const chunks=[];for(let i=0;i<6;i++)chunks.push(chunk('c'+i,filler(2000)));return chunks;}
const QUESTION='What is the normal retirement age?';
test('a maximum-context call answers instead of failing with CONTEXT_LIMIT',async()=>{
  assert.equal(RAG_LIMITS.maxContextCharacters,2800);
  assert.equal(RAG_LIMITS.maxContextChunks,6);
  assert.equal(RAG_LIMITS.outputTokens,384);
  const chunks=corpus();
  const result=await answerQuestion({question:QUESTION,chunks,retrieval:chunks,provider:budgetProvider(),options:{contextCharacters:RAG_LIMITS.maxContextCharacters,maxChunks:RAG_LIMITS.maxContextChunks,maxTokens:RAG_LIMITS.outputTokens}});
  assert.equal(result.status,'answered',JSON.stringify(result.diagnostics));
  assert.equal(result.diagnostics.generationErrorCode,undefined);
  assert.ok(result.diagnostics.promptCharacters>0);
  // Worst case is a 1,000-character prose question: each extra question
  // character adds exactly one character to the JSON question line.
  const worstPromptCharacters=result.diagnostics.promptCharacters+(RAG_LIMITS.questionCharacters-QUESTION.length);
  const worstTokens=Math.ceil((worstPromptCharacters+CHATML_CHARACTERS)/CHARS_PER_TOKEN);
  assert.ok(worstTokens+RAG_LIMITS.outputTokens+8<=PINNED_CONTEXT_TOKENS,'worst-case prompt '+worstPromptCharacters+' chars is '+worstTokens+' tokens, plus '+RAG_LIMITS.outputTokens+' output tokens, over the '+PINNED_CONTEXT_TOKENS+'-token context');
});
test('the default UI path still answers at 2,600 context characters',async()=>{
  const chunks=corpus();
  const result=await answerQuestion({question:QUESTION,chunks,retrieval:chunks,provider:budgetProvider(),options:{contextCharacters:2600,maxChunks:6,maxTokens:384}});
  assert.equal(result.status,'answered',JSON.stringify(result.diagnostics));
  assert.equal(result.diagnostics.generationErrorCode,undefined);
});
