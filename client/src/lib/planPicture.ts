/** A plan's drawing as a picture of exactly so many pixels: for the plan page, and for the page that shows plans off. */
export async function toPng(svg: string, width: number, height: number): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise<void>((done, fail) => {
      img.onload = () => done();
      img.onerror = () => fail(new Error('The battle map could not be made into a picture'));
      img.src = url;
    });
    // Pictures within the drawing are read before it is drawn: some browsers say a drawing is ready before they are.
    await img.decode?.().catch(() => undefined);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [width, height];
    const pen = canvas.getContext('2d');
    if (!pen) throw new Error('This picture is too large for this device. Choose fewer pixels to a square.');
    pen.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('This picture is too large for this device. Choose fewer pixels to a square.'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
