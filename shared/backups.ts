/**
 * How the Backups page names a backup (1.1.32, UX review library-17, jobs-14): by when it was made and why, in the
 * GM's words, with the file name kept for technical details. Pure, for the page and the tests.
 */

/** Why a backup was made, from its file name. */
export function backupWhy(file: string): string {
  const why: [RegExp, string][] = [
    [/-pre-update-step-/, 'Made before an update of the app changed this library (the pictures aren’t in it; they weren’t touched)'],
    [/-pre-update-/, 'Made before a worldbook was updated'],
    [/-pre-import/, 'Made before records were added from files'],
    [/-pre-merge/, 'Made before two records were merged'],
    [/-pre-replace/, 'Made before a find-and-replace'],
    [/-pre-delete-campaign/, 'Made before a campaign was deleted'],
    [/-pre-delete-adventure/, 'Made before an adventure was deleted'],
    [/-pre-restore/, 'Made before a backup was restored'],
    [/-pre-install/, 'Made before a worldbook was added'],
    [/-daily/, 'Made automatically, once a day'],
    [/-manual/, 'Made by you'],
  ];
  return why.find(([re]) => re.test(file))?.[1] ?? 'Made automatically';
}

/** A file's size for the GM: "5.6 MB", "820 KB". */
export function sizeText(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** When a backup was made, on the GM's own clock: "Sunday 6 December 2026, 11:06". */
export function backupWhen(iso: string, locale?: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
