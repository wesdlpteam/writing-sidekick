import {level,levelNames,partnerArt} from './books.js';
import {juniorArt} from './roster.js';
import {stage} from './progress.js';

// One personality stays with the reader through every change of costume.
// The second line is a story starter in the character's own voice.
export const voices={
  Kai:[
    'Kai is curious, a bit impatient and always taking things apart. He once stopped the town clock to find out why it ticked. Echo still has a spare cog.',
    'What would you do with one extra minute that nobody else could see?'
  ],
  Echo:[
    'Echo is a mechanical raven with a brilliant memory and a terrible sense of timing. This loyal bird can repeat any sound, including the giggle Kai was trying to hide.',
    'I heard a tiny knock from inside the clock. Should we knock back?'
  ],
  Zara:[
    'Zara is bold enough to paint a whole wall, but shy about showing anyone her sketchbook. She loves turning mistakes into creatures. Ink began as a smudge.',
    'If your drawing stepped off the page, where would it go first?'
  ],
  Ink:[
    'Ink is a mischievous fox who sneaks through wet paint. A trail of pink paw prints usually means trouble, unless a friend is lost. Then it leads straight home.',
    'I left one paw print on the ceiling. Can you work out how?'
  ],
  Jett:[
    'Jett loves a challenge and builds gadgets from whatever fits in his pockets. He gives every invention a grand name, even the ones that fall apart on take-off.',
    'We can take three things to the moon. What goes in the bag?'
  ],
  Nova:[
    'Nova likes neat maps and exact numbers. This little scout drone has counted every star above the workshop twice. A mysterious new one is making Nova very excited.',
    'I found a planet the size of a marble. Who lives there?'
  ],
  Amara:[
    'Amara stays calm when the path gets slippery. She listens to everyone before choosing a route. The first fresh snow of the year always makes her race ahead.',
    'There are footprints on the frozen lake. Why do they stop halfway?'
  ],
  Frost:[
    'Frost is a crystal wolf who can hear a snowflake land. Wary of strangers at first, Frost will happily share a warm patch of sunshine once you become friends.',
    'Shh. What can you hear underneath the ice?'
  ],
  Ren:[
    'Ren is patient enough to untangle a hundred knots. A good mystery can keep him up all night, especially when someone has torn the last page out of a book.',
    'A book in the sky library knows your name. What does it say?'
  ],
  Rune:[
    'Rune is a proud dragon who guards the rarest books in the sky. There is one secret behind that fierce face. Rune needs a bedtime story to fall asleep.',
    'I hid a secret inside a single word. Which word would you choose?'
  ],
  Talia:[
    'Talia makes friends wherever the tide takes her. She can turn a quiet boat ride into a noisy adventure, and she always saves a seat for the newest explorer.',
    'A glass bottle just washed ashore. Who sent the note inside?'
  ],
  Reef:[
    'Reef is a gentle manta ray who collects sounds from the sea. When Talia misses home, Reef hums the tune of waves breaking on their favourite beach.',
    'Close your eyes. What does a city under the sea sound like?'
  ],
  Eli:[
    'Eli taps out rhythms on desks, lunchboxes and occasionally his shoes. He loves a crowd, but his favourite sound is one person laughing at a joke he wrote.',
    'The whole street started tapping the same beat. What happened next?'
  ],
  Tempo:[
    'Tempo is a playful tiger with a thunderous roar. Even in the middle of a chase, Tempo will stop to help a tiny cricket find its rhythm.',
    'Can you tell a chase story in five quick words?'
  ],
  Noor:[
    'Noor is quietly determined. She draws maps of places she has only read about, then leaves a blank space in each one for a surprise.',
    'Which place would you draw in the blank corner of my map?'
  ],
  Atlas:[
    'Atlas carries a whole mountain on a sturdy shell. This thoughtful tortoise takes a long time to make a promise and always keeps it.',
    'A new light appeared on my mountain last night. Who lit it?'
  ],
  Sora:[
    'Sora notices the smallest glimmer in a dark room. When friends feel nervous, Sora tells wonderfully silly stories until everyone is laughing again.',
    'What tiny thing could light up a whole forest?'
  ],
  Flicker:[
    'Flicker is an excitable lantern moth who glows brighter with every new idea. Keeping a surprise party secret is especially tricky.',
    'My wings just turned purple. What do you think I found?'
  ],
  Luca:[
    'Luca loves going fast and hates waiting for a surprise. He once read the end of a mystery first, then spent a week inventing a better ending.',
    'Start with the finish line. Who got there last, and why?'
  ],
  Bolt:[
    'Bolt is a lightning cheetah who turns everything into a race. When someone falls behind, Bolt doubles back and runs beside them.',
    'I can outrun a storm. What could make me stop?'
  ],
  Imani:[
    'Imani is a patient gardener with a daring streak. She planted a seed from an envelope marked “Do not open” and kept a diary of every strange new leaf.',
    'A door has grown in my favourite tree. Where does it lead?'
  ],
  Bloom:[
    'Bloom is a watchful forest stag. Birds nest among those magnificent antlers, so Bloom has learnt to sneeze very, very quietly.',
    'A bird just told me a secret. What could change the whole forest?'
  ],
  Ash:[
    'Ash is a daydreamer who gives every star a name. When a friend feels left out, Ash joins a few stars together and draws their face in the sky.',
    'One star is swimming away. What is it trying to find?'
  ],
  Tide:[
    'Tide is a gentle whale who swims between galaxies. Tide sings to lost travellers and remembers every voice that has ever sung back.',
    'I heard a reply from the darkest part of space. What did it say?'
  ],
  Maya:['Maya draws her ideas before she writes. She loves to share her stars, even the wonky ones.', 'What can you see in the stars?'],
  Amina:['Amina loves the sound of words. She keeps her favourites in a little blue book.', 'Which word makes you giggle?'],
  Leo:['Leo is full of energy. He loves to dream up a daring escape for his friends.', 'Quick! How do we get out of here?'],
  Toby:['Toby is a kind friend. He reads every ending twice to check that nobody got left behind.', 'How could we help a lost friend?'],
  Mei:['Mei is quiet and clever. She folds tiny paper birds and hides a surprise in each one.', 'What is under this paper wing?'],
  Pebble:['Pebble likes slow mornings and a good long think. This koala hears things that others miss.', 'What made that leaf rustle?'],
  Waffles:['Waffles loves meeting people. This little pup wags a tail at every good idea.', 'Will you read me your best bit?'],
  Mochi:['Mochi is a fussy little cat. Only the perfect word makes that soft purr start.', 'Did the mouse tiptoe or dash?'],
  Pip:['Pip likes a plan. This penguin takes big jobs one little waddle at a time.', 'What shall we do first?'],
  Ember:['Ember is a brave little dragon. When a story gets exciting, tiny sparks pop out.', 'What made me jump?'],
  Bramble:['Bramble is a curious fox. A muddy track looks like a picture to Bramble.', 'Whose paws made these marks?'],
  Bloop:['Bloop loves a chat. Each time this pink axolotl gets an idea, a bubble pops up.', 'What is inside my biggest bubble?'],
  Hoot:['Hoot loves reading aloud. This little owl flaps both wings when a funny line sounds just right.', 'Can you read that bit in a silly voice?'],
  Ziggy:['Ziggy is a little detective. This platypus spots clues in the mud by the creek.', 'Why is there a sock in the creek?'],
  Sprout:['Sprout loves to grow things. A tiny seed can turn into a whole jungle in this dinosaur’s mind.', 'What will grow from this seed?']
};

export function partnerProfile(books,p,role){
  const n=level(books,p);
  return {name:p[role],role:role==='hero'?'Hero':p.kind,level:n,form:levelNames[n-1],
    art:partnerArt(p.id,role,n),scene:`art/worlds/${p.id}-${n}.webp`};
}

export function juniorProfile(state,c){
  const n=stage(state,c);
  return {name:c.name,role:c.kind==='kid'?'Hero':'Sidekick',level:n,form:c.forms[n-1][0],
    art:juniorArt(c.id,n),scene:'lakeside.png',junior:true};
}

// A separate dialog keeps the picker, scroll position and choice underneath it.
export function createProfiles(reader){
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-labelledby','profile-name');
  dialog.setAttribute('aria-describedby','profile-story');
  document.body.append(dialog);
  let source,members,index;
  function draw(){
    reader.stop();
    const person=members[index],other=members[1-index];
    const [story,question]=voices[person.name];
    const type=person.junior?'Stage':'Level';
    const caption=person.junior?'':` · ${person.form}`;
    const canListen=reader.options().voice!=='Unavailable';
    dialog.className='character-profile '+(person.junior?'picture-book':'graphic');
    dialog.innerHTML=`
      <button type="button" class="profile-close" aria-label="Close profile" autofocus>×</button>
      <div class="profile-layout">
        <div class="profile-scene" style="--place:url('${person.scene}')">
          <div class="profile-viewport">
            <div class="profile-canvas">
              <img class="profile-figure" src="${person.art}" alt="${person.name}, ${type} ${person.level}" draggable="false" fetchpriority="high">
            </div>
          </div>
          <span class="profile-level">${type} ${person.level}${caption}</span>
          <button type="button" class="profile-zoom" aria-label="Zoom in on ${person.name}">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
              <circle cx="10" cy="10" r="7.5"/><path d="M16 16l6 6M6.5 10h7"/><path class="zoom-plus" d="M10 6.5v7"/>
            </svg>
          </button>
        </div>
        <div class="profile-text">
          <p class="profile-role">${person.role}</p>
          <h2 id="profile-name">${person.name}</h2>
          <p id="profile-story">${story}</p>
          <blockquote>“${question}”</blockquote>
          <div class="profile-actions">
            ${other?`<button class="primary" data-other>Meet ${other.name} <span aria-hidden="true">→</span></button>`:'<button class="primary" data-back>Back to my crew</button>'}
            ${canListen?'<button class="secondary" data-hear>Listen</button>':''}
          </div>
          <p class="voice-note" role="status"></p>
        </div>
      </div>`;
    dialog.scrollTop=0;
    const portrait=dialog.querySelector('.profile-figure');
    if(portrait.complete) portrait.classList.add('ready');
    else portrait.addEventListener('load',()=>portrait.classList.add('ready'),{once:true});
    if(!dialog.open) dialog.showModal();
    dialog.querySelector('.profile-close').focus({preventScroll:true});
  }
  function zoom(){
    const scene=dialog.querySelector('.profile-scene');
    const viewport=scene.querySelector('.profile-viewport');
    const larger=scene.classList.toggle('enlarged');
    scene.querySelector('.profile-zoom').ariaLabel=larger?'Zoom out':'Zoom in on '+members[index].name;
    // Start just below the top margin so the face stays in view.
    viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2;
    viewport.scrollTop=larger?viewport.clientHeight*.12:0;
    if(larger){
      viewport.tabIndex=0;
      viewport.focus({preventScroll:true});
    }else{
      viewport.removeAttribute('tabindex');
      scene.querySelector('.profile-zoom').focus({preventScroll:true});
    }
  }
  dialog.addEventListener('click',event=>{
    event.stopPropagation();
    if(event.target.closest('.profile-viewport,.profile-zoom')) return zoom();
    const button=event.target.closest('button');
    if(button?.hasAttribute('data-other')){
      index=1-index;
      draw();
    }else if(button?.hasAttribute('data-hear')){
      const {name}=members[index];
      reader.play(button,{id:null,lines:[name,...voices[name]]});
    }else if(button||event.target===dialog){
      dialog.close();
    }
  });
  dialog.addEventListener('close',()=>{
    if(dialog.open) return;
    reader.stop(dialog);
    dialog.replaceChildren();
    if(source?.isConnected) source.focus({preventScroll:true});
    source=members=null;
  });
  return (button,people,selected=0)=>{
    source=button;
    members=people;
    index=selected;
    draw();
  };
}
