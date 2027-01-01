import {expect,it,vi} from "vitest";
import {alignLines,type LineEdit} from "../src/diff-alignment.js";

// The released implementation is deliberately kept as a small-input oracle.
function released(a: string[], b: string[]): LineEdit[] {
  const dp=Array.from({length:a.length+1},()=>new Array<number>(b.length+1).fill(0));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i]![j]=a[i]===b[j]?dp[i+1]![j+1]!+1:Math.max(dp[i+1]![j]!,dp[i]![j+1]!);
  const out: LineEdit[]=[];let i=0,j=0;
  while(i<a.length&&j<b.length){
    if(a[i]===b[j])out.push({op:"equal",beforeIndex:i++,afterIndex:j++});
    else if(dp[i+1]![j]!>=dp[i]![j+1]!)out.push({op:"remove",beforeIndex:i++});
    else out.push({op:"add",afterIndex:j++});
  }
  while(i<a.length)out.push({op:"remove",beforeIndex:i++});
  while(j<b.length)out.push({op:"add",afterIndex:j++});
  return out;
}

it("keeps the released path with both packed and forced linear-memory traceback",()=>{
  const arrays: string[][]=[[]];
  for(let n=1;n<=5;n++)for(let mask=0;mask<(1<<n);mask++)arrays.push(Array.from({length:n},(_,i)=>(mask&(1<<i))?"a":"b"));
  for(const a of arrays)for(const b of arrays){
    const expected=released(a,b);
    expect(alignLines(a,b)).toEqual(expected);
    expect(alignLines(a,b,0)).toEqual(expected);
  }
});

it("uses no direction table when fallback is forced",()=>{
  const a=["a","b","a","b"],b=["b","a","b","a"],expected=released(a,b);
  const spy=vi.spyOn(globalThis,"Uint8Array").mockImplementation(()=>{throw new Error("direction table allocated");});
  try {expect(alignLines(a,b,0)).toEqual(expected);}
  finally {spy.mockRestore();}
});

it("switches above the fixed 8 MiB table without changing a repeated-line tie",()=>{
  const a=Array.from({length:9000},(_,i)=>i%2?"b":"a");
  const b=Array.from({length:9000},(_,i)=>i%2?"a":"b");
  const spy=vi.spyOn(globalThis,"Uint8Array").mockImplementation(()=>{throw new Error("oversized direction table allocated");});
  let result: LineEdit[];
  try {result=alignLines(a,b);}
  finally {spy.mockRestore();}
  expect(result!).toEqual([
    {op:"remove",beforeIndex:0},
    ...Array.from({length:8999},(_,i)=>({op:"equal" as const,beforeIndex:i+1,afterIndex:i})),
    {op:"add",afterIndex:8999},
  ]);
},15000);
