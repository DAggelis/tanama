// Το Studio έχει δικό του layout, χωρίς μενού και καλάθι του καταστήματος
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
