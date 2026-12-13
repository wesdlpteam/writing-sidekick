import test from "node:test";
import assert from "node:assert/strict";
import {letterCheck} from "../js/letter-check.js";


for(const [attempt,target,marks] of [
  ["frend","friend","++_+++"],["boook","book","+++-+"],
  ["teh","the","+--"],["BEar","bear","++++"],
  ["hapy","happy","+++_+"],["cat","cut","+-+"],["play","played","++++_"],
  ["ot","pot","_++"],["don’t","don't","+++++"],["bat","hop","---"]
]){
  test("letter feedback for "+attempt,()=>{
    const cells=letterCheck(attempt,target);
    assert.equal(cells.map(c=>c.letter).join(""),attempt);
    assert.equal(cells.map(c=>c.ok?"+":c.gap?"_":"-").join(""),marks);
  });
}
