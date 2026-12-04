import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

/** Plain browser navigation to a report Route Handler -- Content-Disposition: attachment triggers the download. */
export function DownloadReportLink({ href, label = "Download PDF" }: { href: string; label?: string }) {
  return (
    <Button size="sm" variant="outline" render={<a href={href} target="_blank" rel="noopener" />}>
      <Download />
      {label}
    </Button>
  );
}
