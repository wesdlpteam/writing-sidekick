// Obvious contact details are blanked before a child's writing goes to the feedback model or the
// natural voice:
// email addresses, Australian phone numbers and street addresses. The child's copy on the
// iPad is untouched.
export function minimiseContactDetails(text) {
  return String(text || "")
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/(?:\+?61[ -]?(?:\(0\)[ -]?)?|\(?0)[2-9]\)?(?:[ -]?\d){8}\b/g, "[phone number]")
    .replace(
      /\b\d{1,5}[a-z]?(?:\/\d+)? [A-Z][a-z]+(?: [A-Z][a-z]+)* (?:Street|St|Road|Rd|Avenue|Ave|Drive|Dr|Court|Ct|Crescent|Cres|Place|Pl|Lane|Ln|Way|Parade|Pde|Close|Cl|Highway|Hwy|Terrace|Tce|Boulevard|Blvd)\b\.?/g,
      "[address]",
    )
    // Children often leave out the capitals. "5 kids ran down the street" is not an address.
    .replace(/\b\d{1,5}[a-z]? (?!(?:the|a|an|my|our|your|his|her|their|this|that|one|every|each)\b)[a-z]+ (?:street|road|avenue|crescent|highway|terrace|boulevard)\b/gi, "[address]");
}
