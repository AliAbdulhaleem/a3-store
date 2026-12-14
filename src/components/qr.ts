import QRCode from 'qrcode';

export function createQrCodeImage(
  value: string,
  options: { size?: number; label: string; className?: string }
): HTMLImageElement {
  const size = options.size ?? 148;
  const img = document.createElement('img');
  img.className = options.className ? `qr-img ${options.className}` : 'qr-img';
  img.width = size;
  img.height = size;
  img.alt = options.label;

  void QRCode.toDataURL(value, {
    width: size * 2,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: {
      dark: '#111116',
      light: '#FFFFFF',
    },
  })
    .then((dataUrl) => {
      img.src = dataUrl;
    })
    .catch(() => {
      img.alt = 'QR code unavailable';
    });

  return img;
}
