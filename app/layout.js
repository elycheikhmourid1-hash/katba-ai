import "./globals.css";
import { IBM_Plex_Sans_Arabic } from "next/font/google";

const font = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "500", "700"], display: "swap" });

export const metadata = {
  title: "كَتبة — اكتب وصف منتجاتك بالذكاء الاصطناعي في 10 ثوانٍ | AICore Digital",
  description:
    "كَتبة أداة عربية تكتب عنوان ووصف منتجك ونقاط المميزات وSEO والهاشتاقات لمتاجر سلة وزد وShopify وإنستغرام وواتساب. جرّبها مجاناً بدون تسجيل.",
  keywords: ["وصف منتجات", "سلة", "زد", "شوبيفاي", "ذكاء اصطناعي", "كتابة محتوى", "SEO"],
  openGraph: {
    title: "كَتبة — وصف منتجات عربي يبيع",
    description: "عنوان + وصف + مميزات + SEO + هاشتاقات لمنتجك في 10 ثوانٍ. 3 مرات مجاناً.",
    locale: "ar_SA",
    type: "website",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <body className={font.className}>{children}</body>
    </html>
  );
}
