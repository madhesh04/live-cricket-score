import { Palette } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { setAppearance, useAppearance } from "@/hooks/useAppearance";
import { ACCENTS, BACKGROUNDS, DEFAULT_APPEARANCE, MODES } from "@/lib/appearance";
import { cn } from "@/lib/utils";

function Choices<T extends string>({ label, options, value, onPick }: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onPick: (value: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="space-y-2">
      <p className="font-semibold">{label}</p>
      <div className="grid grid-cols-3 gap-2">
        {options.map((o) => (
          <Button
            key={o.value}
            variant={value === o.value ? "default" : "outline"}
            aria-pressed={value === o.value}
            className="h-auto min-h-10 whitespace-normal px-2"
            onClick={() => onPick(o.value)}
          >
            {o.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

export function AppearanceButton() {
  const { mode, accent, background } = useAppearance();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Appearance">
          <Palette className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Appearance</DialogTitle>
          <DialogDescription>Saved on this device only.</DialogDescription>
        </DialogHeader>
        <Choices label="Theme" options={MODES} value={mode} onPick={(v) => setAppearance({ mode: v })} />
        <div role="group" aria-label="Accent colour" className="space-y-2">
          <p className="font-semibold">Accent colour</p>
          <div className="flex flex-wrap items-center gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                aria-label={a.name}
                aria-pressed={accent === a.value}
                onClick={() => setAppearance({ accent: a.value })}
                style={{ backgroundColor: a.value }}
                className={cn("h-10 w-10 rounded-full", accent === a.value && "ring-2 ring-foreground ring-offset-2 ring-offset-background")}
              />
            ))}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="color"
                value={accent}
                onChange={(e) => setAppearance({ accent: e.target.value })}
                className="h-10 w-10 cursor-pointer bg-transparent"
              />
              Your own
            </label>
          </div>
        </div>
        <Choices label="Background" options={BACKGROUNDS} value={background} onPick={(v) => setAppearance({ background: v })} />
        <Button variant="ghost" onClick={() => setAppearance(DEFAULT_APPEARANCE)}>
          Reset to default
        </Button>
      </DialogContent>
    </Dialog>
  );
}
