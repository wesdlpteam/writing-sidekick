// Entirely invented pieces for longer writing: does the app know what it has not seen, and does it
// keep up with three or four pages? `complete` is the child's answer to "Is that all of your writing?"
// Entries in agreed and never are move or area keys from api/_criteria.js.
const cave=`The Cave Behind the Waterfall
Every summer our family camps at Pebble Creek. This year my cousin Noor came with us. On the first morning we walked up the creek to look for smooth stones. The water was freezing and it made my toes go numb.
Noor climbed up on a big rock near the waterfall. She pointed and yelled at me to come and look. Behind the water there was a dark gap. It was just big enough for one person to squeeze through. I felt nervous but I wanted to see what was inside.

We held our breath and ran under the water. It hit my head like a bucket of marbles. Inside the cave it was quiet and it smelt like wet dirt. Noor turned on her little torch. The walls were covered in tiny white crystals and they sparkled when the light touched them.
We walked further in. The ground was slippery so we held on to the wall. Then I saw something on the ground. It was an old tin box with a rusty lock. I picked it up and it rattled.

I hit the lock with a rock three times and it broke. Inside the box there was a map and a silver whistle. The map was yellow and the corners were torn. It showed the creek and the waterfall and a red cross near our camp.
Noor picked up the whistle and blew it. It didnt make any sound that I could hear. But then we heard a scratching noise from the back of the cave. It got louder. Noor grabbed my arm. Two green eyes were looking at us from the dark.

I wanted to run but my legs would not move. The eyes came closer and closer. It was a dog. It was skinny and its fur was muddy and it had a silver tag on its collar. The tag had the same red cross as the map.
The dog picked up the map in its teeth and ran past us out of the cave. We chased it through the waterfall and down the creek. It ran straight to our camp and started digging under the big gum tree. Dirt flew everywhere. Then its paw hit something hard and we went to have lunch.`;
const talk=`The Night Bus
The bus was empty except for Theo and a woman in a green coat. Rain ran down the windows in long crooked lines. Are you lost she said. No I am going to my aunt's house he said. This bus doesnt go there she said. Theo looked up at the sign and the numbers were changing by themselves. Where does it go he asked. It goes where you need to go she said. His stomach dropped. I need to get off now he said. Then press the button she said.
Theo pressed it. The bus stopped at a street he had never seen, but there was his aunt under a yellow umbrella, waving both arms. How did you know I would be here he said. A woman in a green coat rang me she said. Theo spun around. The road behind him was empty, and the only thing left was a dry patch the shape of a bus. He took his aunt's hand and held it all the way home.`;
export const wholeSamples=[
  {yearLevel:5,level:'whole-four-pages',genre:'narrative',complete:true,agreed:['story_ending','text_structure'],transcript:cave},
  {yearLevel:5,level:'part-four-pages',genre:'narrative',complete:false,never:['story_ending'],transcript:cave},
  {yearLevel:6,level:'whole-talking',genre:'narrative',complete:true,agreed:['who_is_talking','paragraphing'],never:['story_ending'],transcript:talk},
  {yearLevel:4,level:'whole-eight-words',genre:'recount',complete:true,agreed:['elaborate','ideas'],never:['story_ending'],transcript:'I went to the zoo and saw lions.'},
  {yearLevel:3,level:'whole-the-end',genre:'narrative',complete:true,agreed:['story_ending','text_structure'],transcript:'Milo the mouse lived in a piano. One day the piano began to shake. A giant ginger cat was sitting on the keys. Milo could not get out to find food. He was very hungry. He pushed a black key from the inside and it made a loud plonk. The cat looked down the hole with one yellow eye. The end.'},
  {yearLevel:4,level:'unknown-persuasive',genre:'persuasive',never:['specific_to_general_conclusion'],transcript:'Every classroom should have a pet. Firstly, looking after an animal teaches us to be responsible. Somebody has to fill the water bowl every single morning, even when they are busy. If they forget, the animal gets thirsty.\nSecondly, pets help people feel calm. When I am worried about a test I like to watch our fish swim around because it slows my breathing down. My friend says the same thing about her rabbit.\nThirdly, we can learn science from a pet. We could measure how much it grows and'},
  {yearLevel:2,level:'junior-stops',genre:'narrative',never:['story_ending'],transcript:'Pip the penguin lost his red scarf. He looked under the ice. He looked in the snow. A big seal had it on his head. Pip asked for it back. The seal said no.'},
];
