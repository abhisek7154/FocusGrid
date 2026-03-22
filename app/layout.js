import "./globals.css";

export const metadata = {
  title: "FocusGrid",
  description: "A clean productivity app with an Eisenhower Matrix and Pomodoro timer."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
