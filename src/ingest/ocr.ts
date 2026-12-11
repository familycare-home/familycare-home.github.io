export async function ocrImage(
  image: Blob,
  language = 'eng',
  onProgress?: (percent: number) => void,
): Promise<string> {
  void onProgress
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker(language, undefined, {
    workerPath: '/ocr/worker.min.js',
    corePath: '/ocr',
    langPath: '/ocr',
  })
  worker.setParameters({ preserve_interword_spaces: '1' })
  const result = await worker.recognize(image)
  await worker.terminate()
  return result.data.text
}
