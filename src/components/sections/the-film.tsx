import tall from "@/assets/film-tall-poster.jpg";
import wide from "@/assets/film-wide-poster.jpg";
import { Film } from "../film";

export function TheFilm() {
  return (
    <section id="film" aria-labelledby="film-title" className="bg-cream pt-14 pb-6 md:pt-20 md:pb-12">
      <div className="shell">
        <h2 id="film-title" className="text-title">
          In 2027, let&rsquo;s listen.
        </h2>
        <div className="mt-8 md:mt-12">
          <Film
            wide={{ src: "/clips/film-wide.mp4", poster: wide }}
            tall={{ src: "/clips/film-tall.mp4", poster: tall }}
            captions="/clips/film.vtt"
            label="The CODAQ film: what does this dog want?"
          />
        </div>
        <p className="mt-5 max-w-[62ch]">
          The collar is in development. The meanings and confidence scores on the film&rsquo;s cards are simulated, to show
          where we want to go. Only the scene marked &ldquo;Research prototype, real output&rdquo; is real output.
        </p>
      </div>
    </section>
  );
}
