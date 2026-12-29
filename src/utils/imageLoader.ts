export function getImageUrl(imagePath: string): string {
  const encoded = imagePath.split('/').map(encodeURIComponent).join('/');
  return `/images/${encoded}`;
}
