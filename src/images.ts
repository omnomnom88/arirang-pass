/**
 * The painting's image file. Imported so that Vite serves it and ships it with the build.
 */
import mountainPassUrl from '../assets/images/mountain-pass.png?url';

let mountainPass: Promise<HTMLImageElement | null> | undefined;

/**
 * Loads mountain-pass.png once; later calls give the same answer, so there is no retry. Resolves to
 * the loaded image, or to null when the file cannot be loaded.
 */
export function loadMountainPass(): Promise<HTMLImageElement | null> {
  return (mountainPass ??= new Promise((done) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => done(null);
    image.src = mountainPassUrl;
  }));
}
