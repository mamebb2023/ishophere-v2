import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

interface DeleteAccountFormProps {
  value: string;
  onChange: (value: string) => void;
  deleting: boolean;
  onSubmit: (event: React.FormEvent) => void;
  submitLabel?: string;
}

export function DeleteAccountForm({
  value,
  onChange,
  deleting,
  onSubmit,
  submitLabel = "Delete",
}: DeleteAccountFormProps) {
  return (
    <form className="mt-4 flex flex-col gap-3" onSubmit={onSubmit}>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="account-delete-password">Current password</Label>
        <Input
          id="account-delete-password"
          type="password"
          autoComplete="current-password"
          placeholder="Confirm it's you"
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
      <Button type="submit" disabled={deleting}>
        {deleting ? <Spinner /> : null}
        {submitLabel}
      </Button>
    </form>
  );
}
