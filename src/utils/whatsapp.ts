export function generateWhatsAppShareUrl(apkName: string, pageUrl: string): string {
  const message = `Check out ${apkName} on Uakasha APK Hub!\n${pageUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
