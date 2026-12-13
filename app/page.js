import Experience from '../components/Experience';
import { img } from '../lib/data';

export default function Page() {
  return (
    <>
      <link rel="preload" as="image" href={img('bg-weekday')} />
      <Experience />
    </>
  );
}
