// Fifteen entirely invented pieces, as uneven as real classroom drafts. No line, name or idea
// comes from a student. Each has one built-in problem and the first steps that would be good
// teaching for it. Those were agreed before any run, so the app is never marked by its own answer.
// Entries in agreed and never are move or area keys from api/_criteria.js.
const craft=['audience','text_structure','ideas','character_setting','vocabulary','cohesion','paragraphing','sentence_structure'];

export const messySamples = [
  // Sound spelling, no full stops at all.
  {yearLevel:1,level:'messy-recount',genre:'recount',agreed:['run_on_fix','fragment_fix','sentence_structure'],
    transcript:'we wet to the farm I sor a big pig in the mud I fed a lam it likt my hand I was so hape'},

  // Every sentence starts the same way.
  {yearLevel:1,level:'messy-report',genre:'report',agreed:['because_but_so','sentence_expansion','elaborate'],
    transcript:'Frogs are green. Frogs can jump. Frogs can swim. Frogs eat flys. Frogs liv in ponds. Frogs hav long legs.'},

  // Good story, told in long "and then" chains.
  {yearLevel:2,level:'messy-narrative',genre:'narrative',agreed:['run_on_fix'],
    transcript:'The sneaky possum\nOne nite Ruby herd a noise on the roof and she got out of bed and then she got her torch and then she went outside and it was very dark and she saw too shiny eyes looking at her. It was a possum and it had her dads sandwich and it was eating it and Ruby said that is not yours and then the possum ran along the fence and then it jumpt onto the shed and Ruby chased it and then she triped over the hose and the water came on and it went evrywhere. The possum was all wet and it looked sad and Ruby felt sorry for it and then she got a towel and put it on the grass and then the possum sat on it and then it gave her back the crust and Ruby laught and then her dad came out and he said why are you wet and she said you wont beleive me and then they all went inside exept the possum.'},

  // Very short, choppy sentences.
  {yearLevel:2,level:'messy-recount',genre:'recount',agreed:['sentence_combining','sentence_expansion','transition'],
    transcript:'On Sunday I went to the beach. I went with Nan. It was hot. I had a swim. The water was cold. I made a sand castel. It was big. I put shells on it. A wave came. It fell down. I was sad. We had hot chips. A seagull took one. I laughed. We went home. I was tired. It was fun.'},

  // One reason, said again and again.
  {yearLevel:2,level:'messy-persuasive',genre:'persuasive',agreed:['because_but_so','elaborate','persuasive_devices'],
    transcript:'I think we shood have a class pet. A pet is fun. It is fun to have a pet. We can play with it and it is fun. A pet will be good for our class. Everyone will like it becos it is fun. Plese can we get a pet.'},

  // Lots of talk with no speech marks, and missing full stops.
  {yearLevel:3,level:'messy-narrative',genre:'narrative',agreed:['run_on_fix','sentence_structure'],
    transcript:'The Missing Trophy\nAva ran into the hall and stopped where is the trophy she shouted. The glass box was empty and the door was open. I dont know said Max it was here this morning. They looked on the floor and there was a line of blue paint it went all the way to the art room. Lets follow it wispered Ava. Max was scared but he went anyway the door creaked and they looked inside. There was Mr Pike with a paint brush in his hand and the trophy was on the table what are you doing yelled Max. Mr Pike jumped and droped the brush oh you found me he said I am painting our school colours on it for the asembly. Ava started to laugh so it was not stolen she said. No said Mr Pike but now you have to keep the secrit. Max held the brush and they finished the last bit together'},

  // A lovely opening that stops in the middle.
  {yearLevel:3,level:'messy-narrative-2',genre:'narrative',agreed:['elaborate','text_structure'],
    transcript:'Zac found a small door behind the bookshelf in his room. It was only as big as a shoe box and it had a gold handel. He had never seen it before. He pushed the shelf out of the way and turned the handle. It was stiff but it opend. Warm air came out and it smelt like popcorn. Inside there was a tiny staircase going down and down. Zac could hear music and lots of little voices. He put his head in to see. Then a voice said you are late.'},

  // True facts in tiny separate sentences.
  {yearLevel:3,level:'messy-report',genre:'report',agreed:['sentence_combining','sentence_expansion'],
    transcript:'Octopuses live in the sea. They have eight arms. They have suckers on there arms. The suckers help them hold things. They have three harts. They have blue blood. They eat crabs. They eat fish. They can change colour. They hide from sharks. They can squirt ink. The ink is black. They have no bones. They can fit in small holes. They are very smart. Some live for one year.'},

  // Lively ideas under about twenty misspellings.
  {yearLevel:4,level:'messy-narrative',genre:'narrative',agreed:craft,never:['spelling','punctuation','run_on_fix','fragment_fix'],
    transcript:'The Clockwork Crab\nDeep under the peir, were the water was black and cold, somthing went tick. Priya leened over the edge with her lantern. A crab made of brass was climing the post, and its eyes glowd like two tiny candels. "You\'re late," it said in a voyce like a rusty gate. Priya nearly droped the lantern. "Late for what?" she wisperd. The crab tapped one claw agenst the wood. "The tide has stoped, and only a human can wind it up agen." It held out a key covered in barnicles. Priya\'s hart thumped. Behind her, the town was sleeping, and nobody new that the sea was standing perfectly still. She took a deep breth, gripped the key and climed down into the dark, were a thousand little weels were waiting for her to begin.'},

  // A clear story with the tense and small-word slips of a student who is learning English.
  {yearLevel:4,level:'messy-recount',genre:'recount',agreed:['sentence_expansion','because_but_so','sentence_structure'],
    transcript:'Last week my family go to the big market in city. My mother buy fish and many vegetable. The man at fish shop was very funny, he throw the fish to other man and everybody clap. I was carry the bag and it was so heavy. Then my little brother he is lost. We look everywhere, near the fruit, near the toilet, near the door. My mother start to cry. I go back to fish shop and my brother is there. He was sitting on the box and the funny man give him a orange. My mother hug him very strong. After that we eating dumplings and my mother hold his hand all the time.'},

  // Good reasons packed into one long paragraph.
  {yearLevel:4,level:'messy-persuasive',genre:'persuasive',agreed:['persuasive_devices','paragraphing','paragraph_focus','topic_sentence'],
    transcript:'Our school should have longer lunch times because we do not get enough time to eat and play. First of all, lunch is only forty minutes and ten minutes of that is eating inside. By the time we get our hats and walk to the oval we only get a short game. Some kids eat really fast so they can go outside and that gives them sore tummys. Another reason is that running around helps us learn. When I sit for a long time I get wriggly and I stop listening. Some teachers might say we will miss out on work, but we could start school ten minutes earlier. Also friends need time to sort out problems. If the bell goes in the middle of a fight you stay angry all afternoon. That is why lunch should be longer.'},

  // Strong facts in no order.
  {yearLevel:5,level:'messy-report',genre:'report',agreed:['transition','topic_sentence','cohesion','paragraphing','paragraph_focus'],
    transcript:'Volcanoes\nA volcano is a mountain that can erupt. Lava is melted rock and it can be over one thousand degrees. People grow crops near volcanoes because the soil is rich. There are three main types of volcano. Some volcanoes are under the sea. Magma is melted rock that is still under the ground. Ash can stop planes from flying. In Hawaii, the volcanoes erupt slowly and the lava runs down like thick honey. Scientists use special machines called seismometers to feel the ground shaking. A volcano that has not erupted for a very long time is called dormant. When the pressure gets too high, the magma is pushed up. The three types are shield, composite and cinder cone. People have to leave there homes when a volcano might erupt. The Ring of Fire is around the Pacific Ocean and it has most of the volcanoes. Warning signs are small earthquakes and gas.'},

  // Strong and nearly clean. A repair here would waste the student's one job.
  {yearLevel:6,level:'messy-narrative',genre:'narrative',agreed:craft,never:['run_on_fix','fragment_fix','spelling','punctuation'],
    transcript:'The Piano in the Shed\nGrandpa\'s piano had not made a sound since the flood. It stood at the back of the shed under a grey blanket, its lid swollen shut, smelling of mud and old newspaper.\n\n"Leave it," Mum said. "Some things are finished."\n\nBut every afternoon, when the house was quiet, I carried out a screwdriver and a jar of warm water. I cleaned one key at a time. Some were stuck fast. Others sank slowly, as if they were remembering what to do. On the ninth day, the lowest key gave a groan so deep that the spiders ran.\n\nI laughed out loud, and then I heard a chair scrape on the verandah.\n\nGrandpa was standing in the doorway. He hadn\'t walked that far since winter. His hands hung at his sides, the fingers curled like dry leaves. He looked at the jar, the screwdriver and the row of pale, clean keys.\n\n"You\'ve missed one," he said.\n\nHe sat down beside me. His thumb found the note without looking. It was cracked and sour and slightly late, but it was a note. He played it again. Then he played the one next to it.\n\nNeither of us noticed that Mum had stopped watering the garden, or that the hose was still running across the path.'},

  // Vivid and strong, but the sentences run together. The first job is the repair and the
  // second one on offer must stretch a strength, never another repair.
  {yearLevel:6,level:'messy-narrative-2',genre:'narrative',agreed:['run_on_fix','sentence_structure'],stretchSecond:true,
    transcript:'Dust\nThe dust storm came on a Tuesday and it swallowed the school bus first one second the bus was there, yellow and rattling, the next there was only a brown wall that hummed like a thousand bees. Tess pressed her face against the window of the shop and she could taste the dirt through the glass nobody spoke. Old Mr Webb turned off the radio and then all you could hear was the tin roof lifting and dropping, lifting and dropping, like something was trying to breathe under it "My brother is on that bus" she said and her voice came out smaller than she meant. Mr Webb took the rope from behind the counter and he tied one end to the petrol pump and the other end around his waist and he didnt say anything brave he just nodded at her and walked into the brown. The rope slid through her fingers a bit at a time and it jerked and it stopped and it jerked again and Tess counted to sixty and then she counted to sixty again then the rope went loose'},

  // A strong argument with a rushed ending.
  {yearLevel:6,level:'messy-persuasive',genre:'persuasive',agreed:['concluding_sentence','specific_to_general_conclusion','text_structure'],
    transcript:'Imagine walking home in February with the footpath burning through your shoes. On my street there is no shade at all, not one tree from the corner to the school gate. Our council should plant trees along every street that children use to get to school.\n\nFirstly, trees keep us cool. A shady footpath can be many degrees cooler than a bare one. On hot days my little sister has to stop and pour water on her hands because the handle of her scooter is too hot to touch. If there were trees, families would choose to walk instead of driving one kilometre in an air conditioned car.\n\nSecondly, trees make places feel cared for. When the council planted six gum trees near the library, people started sitting there to eat lunch. Someone even painted the old bench. Nobody had bothered with that corner for years.\n\nSome people argue that trees cost too much and that their roots crack the footpath. It is true that roots can cause damage, but choosing the right kind of tree and planting it in a deep bed solves most of this. Repairing a few cracks is cheaper than treating people for heat stroke.\n\nSo plant trees. The end.'},
];
