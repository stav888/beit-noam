import Boutique from '../components/Boutique';
import { img } from '../lib/data';

export default function Page() {
  return (
    <>
      <link rel="preload" as="image" href={img('room-weekday-tall')} media="(max-aspect-ratio: 19/20)" />
      <link rel="preload" as="image" href={img('room-weekday-wide')} media="(min-aspect-ratio: 19/20)" />
      <Boutique />
    </>
  );
}
