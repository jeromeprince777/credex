import "./globals.css";
export const metadata = {
  title: "Token Receipt · LLM cost optimizer",
  description:
    "Estimate monthly LLM costs, compare models and check each saving with an itemised receipt.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
