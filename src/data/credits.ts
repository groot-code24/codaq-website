export interface Credit {
  title: string;
  author: string;
  source: string;
  licence: string;
  licenceUrl: string;
  usedFor: string;
  changes: string;
}

const commons = "https://commons.wikimedia.org/wiki/File:";
const cc0 = { licence: "CC0 1.0", licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/" };

export const clipCredits: readonly Credit[] = [
  {
    title: "Shiba hond die wil wandelen, -Oct, 2012 a",
    author: "noritama1954",
    source: `${commons}Shiba_hond_die_wil_wandelen,_-Oct,_2012_a.ogv`,
    licence: "CC BY 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by/3.0/",
    usedFor: "The film, and the prototype clip and its sound. The sound-wave line in the opening section, in the prototype and in “How it works” is drawn from the loudness of this recording.",
    changes: "Cut to 13 seconds, noise reduced, colour graded, sound filtered and limited, resized and compressed.",
  },
  {
    title: "Andra and Billy",
    author: "Joaquim Baeta",
    source: `${commons}Andra_and_Billy.webm`,
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    usedFor: "The cat in the film, in “Vision” and in “The road ahead”.",
    changes: "Cut, cropped, colour graded, sound removed, resized and compressed. One still taken from it.",
  },
  {
    title: "Cows in Saskatchewan",
    author: "taylorandayumi",
    source: `${commons}Cows_in_Saskatchewan.webm`,
    licence: "CC BY 2.0",
    licenceUrl: "https://creativecommons.org/licenses/by/2.0/",
    usedFor: "The cows in “Vision” and “The road ahead”.",
    changes: "Cut, cropped, colour graded, sound removed, resized and compressed. One still taken from it.",
  },
  {
    title: "Pahrump, Nevada - Dog behind fence says Bark Bark Bark Bark",
    author: "Alexis Jazz",
    source: `${commons}Pahrump,_Nevada_-_Dog_behind_fence_says_Bark_Bark_Bark_Bark.webm`,
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    usedFor: "The dog behind a fence in the film, and the bark of the puppy in the waitlist popup.",
    changes: "Cut, cropped, colour graded, resized and compressed. For the puppy: three barks cut out, pitch raised.",
  },
  {
    title: "A Happy Dog on a Papuan Beach",
    author: "Joaquim Baeta",
    source: `${commons}A_Happy_Dog_on_a_Papuan_Beach.webm`,
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    usedFor: "The dog on a beach in the film.",
    changes: "Cut, cropped, colour graded, resized and compressed.",
  },
  {
    title: "2022-10-01 MIRKE RTIODACTYLA Bos taurus DOMAČE GOVEDO 3",
    author: "NaIzletuSi",
    source: `${commons}2022-10-01_MIRKE_RTIODACTYLA_Bos_taurus_DOMA%C4%8CE_GOVEDO_3.webm`,
    licence: "CC BY 3.0",
    licenceUrl: "https://creativecommons.org/licenses/by/3.0/",
    usedFor: "The calf in the film.",
    changes: "Cut, cropped, colour graded, resized and compressed.",
  },
];

export const photoCredits: readonly Credit[] = [
  {
    title: "Dog stares out window (Unsplash)",
    author: "Michael Mroczek (mroczekm)",
    source: `${commons}Dog_stares_out_window_(Unsplash).jpg`,
    ...cc0,
    usedFor: "“We look.”",
    changes: "Cropped, resized and compressed.",
  },
  {
    title: "Dog waits for owner on leash (Unsplash)",
    author: "Qusai Akoud (qusaiakoud)",
    source: `${commons}Dog_waits_for_owner_on_leash_(Unsplash).jpg`,
    ...cc0,
    usedFor: "“We listen.”",
    changes: "Cropped, resized and compressed.",
  },
  {
    title: "Earnest dog in the grass (Unsplash)",
    author: "Rodion Kutsaev (frostroomhead)",
    source: `${commons}Earnest_dog_in_the_grass_(Unsplash).jpg`,
    ...cc0,
    usedFor: "“And then, we guess.”",
    changes: "Cropped, resized and compressed.",
  },
  {
    title: "Man and his dog (Unsplash)",
    author: "adrian (aows)",
    source: `${commons}Man_and_his_dog_(Unsplash).jpg`,
    ...cc0,
    usedFor: "The snowfield in “Vision”.",
    changes: "Cropped, resized and compressed.",
  },
];
