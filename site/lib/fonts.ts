import { Alegreya_Sans, Red_Hat_Mono, Reem_Kufi } from "next/font/google";

const reemKufi = Reem_Kufi({ subsets: ["latin"], variable: "--font-reem-kufi" });

const alegreyaSans = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], style: ["normal", "italic"], variable: "--font-alegreya-sans" });

const redHatMono = Red_Hat_Mono({ preload: false, subsets: ["latin"], variable: "--font-red-hat-mono" });

export const fontVariables = `${reemKufi.variable} ${alegreyaSans.variable} ${redHatMono.variable}`;
