import { chapters } from '../content';
import { ChapterSection } from './ChapterSection';

export function Journey() {
  return (
    <div id="journey">
      {chapters.map((chapter) => (
        <ChapterSection key={chapter.id} chapter={chapter} />
      ))}
    </div>
  );
}
