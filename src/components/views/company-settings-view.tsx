"use client";

import { useEffect, useState, useRef } from "react";
import {
  Building2,
  Globe,
  Briefcase,
  Users,
  Crown,
  Check,
  Sparkles,
  CreditCard,
  Bell,
  Upload,
  ImageIcon,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useAppStore } from "@/stores/app-store";
import { api } from "@/lib/api-client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LoadingState } from "@/components/shared/empty-state";
import { formatDate, initials } from "@/lib/format";
import { toast } from "sonner";

export function CompanySettingsView() {
  const company = useAppStore((s) => s.company);
  const refreshUser = useAppStore((s) => s.refreshUser);
  const setView = useAppStore((s) => s.setView);

  if (!company) {
    return <LoadingState label="Loading..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your company profile, billing, and notifications.
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="billing">Billing</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="mt-4">
          <ProfileTab
            logo={company.logo}
            name={company.name}
            email={company.email}
            website={company.website}
            industry={company.industry}
            size={company.size}
            createdAt={company.createdAt}
            onLogoUploaded={refreshUser}
          />
        </TabsContent>

        <TabsContent value="billing" className="mt-4">
          <BillingTab
            isPro={company.isPro}
            onUpgrade={async () => {
              try {
                const res = await api.post<{
                  ok: boolean;
                  message: string;
                }>("/api/stripe/create-checkout", { plan: "pro" });
                if (res.ok) {
                  toast.success("Pro activated! Enjoy unlimited hiring.");
                  await refreshUser();
                }
              } catch (err) {
                toast.error(
                  err instanceof Error ? err.message : "Failed to upgrade",
                );
                console.error(err);
              }
            }}
            onCancel={async () => {
              try {
                const res = await api.post<{ ok: boolean; isPro: boolean }>(
                  "/api/stripe/cancel",
                );
                if (res.ok) {
                  toast.success("Subscription cancelled");
                  await refreshUser();
                }
              } catch (err) {
                toast.error("Failed to cancel subscription");
                console.error(err);
              }
            }}
            onPortal={async () => {
              try {
                const res = await api.get<{
                  url: string | null;
                  simulated: boolean;
                  message?: string;
                }>("/api/stripe/portal");
                if (res.url) {
                  window.open(res.url, "_blank");
                } else {
                  toast.info("Billing portal is simulated in this demo");
                }
              } catch (err) {
                toast.error("Failed to open billing portal");
                console.error(err);
              }
            }}
            goToSettings={() => setView("company-post-job")}
          />
        </TabsContent>

        <TabsContent value="notifications" className="mt-4">
          <NotificationsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ===== Profile Tab =====

function ProfileTab({
  logo,
  name,
  email,
  website,
  industry,
  size,
  createdAt,
  onLogoUploaded,
}: {
  logo?: string | null;
  name: string;
  email: string;
  website?: string | null;
  industry?: string | null;
  size?: string | null;
  createdAt: string;
  onLogoUploaded: () => Promise<void>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(logo ?? null);

  useEffect(() => {
    setLogoPreview(logo ?? null);
  }, [logo]);

  async function handleUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please upload an image file");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be smaller than 2MB");
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("type", "logo");
      const res = await api.upload<{ url: string }>("/api/upload", fd);
      setLogoPreview(res.url);
      await onLogoUploaded();
      toast.success("Logo updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to upload logo");
      console.error(err);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Company logo</CardTitle>
          <CardDescription>
            This appears on your job listings and candidate-facing pages.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <Avatar className="h-20 w-20">
            {logoPreview ? (
              <AvatarImage src={logoPreview} alt={name} />
            ) : null}
            <AvatarFallback className="bg-blue-100 text-xl font-bold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleUpload(f);
                e.target.value = "";
              }}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                {uploading ? "Uploading..." : "Upload new logo"}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              PNG, JPG or SVG. Max 2MB. Recommended size 256x256px.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Company information</CardTitle>
          <CardDescription>
            These details are shown to candidates on your job postings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoField icon={Building2} label="Company name" value={name} />
            <InfoField icon={Briefcase} label="Industry" value={industry} />
            <InfoField icon={Globe} label="Website" value={website} />
            <InfoField icon={Users} label="Company size" value={size} />
          </div>
          <Separator />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoField icon={CreditCard} label="Email" value={email} />
            <InfoField
              icon={ShieldCheck}
              label="Member since"
              value={formatDate(createdAt)}
            />
          </div>
          <div className="rounded-lg border border-dashed bg-muted/30 p-4 text-sm text-muted-foreground">
            <p>
              <Sparkles className="mr-1 inline h-3.5 w-3.5 text-blue-600" />
              Profile editing is coming soon. To update your logo, use the uploader
              above. For other changes, contact support.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoField({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Building2;
  label: string;
  value?: string | null;
}) {
  return (
    <div className="space-y-1">
      <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </Label>
      <p className="text-sm font-medium">{value || "—"}</p>
    </div>
  );
}

// ===== Billing Tab =====

function BillingTab({
  isPro,
  onUpgrade,
  onCancel,
  onPortal,
  goToSettings,
}: {
  isPro: boolean;
  onUpgrade: () => Promise<void>;
  onCancel: () => Promise<void>;
  onPortal: () => Promise<void>;
  goToSettings: () => void;
}) {
  const [upgrading, setUpgrading] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);

  async function handleUpgrade() {
    setUpgrading(true);
    try {
      await onUpgrade();
    } finally {
      setUpgrading(false);
    }
  }

  async function handleCancel() {
    setCancelling(true);
    try {
      await onCancel();
      setCancelOpen(false);
    } finally {
      setCancelling(false);
    }
  }

  async function handlePortal() {
    setPortalLoading(true);
    try {
      await onPortal();
    } finally {
      setPortalLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card className={isPro ? "border-blue-200 dark:border-blue-900" : ""}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                {isPro ? "Pro Plan" : "Free Plan"}
                {isPro && (
                  <Badge className="bg-blue-600 text-white">
                    <Check className="h-3 w-3" />
                    Active
                  </Badge>
                )}
              </CardTitle>
              <CardDescription>
                {isPro
                  ? "$49/month · Billed annually as a simulated charge"
                  : "$0/month · Limited features for getting started"}
              </CardDescription>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-400">
              <Crown className="h-6 w-6" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isPro && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3 text-sm dark:border-amber-900 dark:bg-amber-950/20">
              <p className="font-medium text-amber-800 dark:text-amber-300">
                You&apos;re on the Free plan
              </p>
              <p className="mt-1 text-amber-700 dark:text-amber-400">
                Limited to 3 active jobs. Upgrade for unlimited jobs and AI features.
              </p>
            </div>
          )}

          <ul className="space-y-2 text-sm">
            <Feature included text="Unlimited job postings" />
            <Feature included text="AI-powered candidate scoring" />
            <Feature included={isPro} text="AI interview question generation" />
            <Feature included={isPro} text="Advanced analytics & reporting" />
            <Feature included={isPro} text="Priority support" />
          </ul>

          <div className="flex flex-wrap gap-2">
            {!isPro ? (
              <Button
                onClick={handleUpgrade}
                disabled={upgrading}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {upgrading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Crown className="h-4 w-4" />
                    Upgrade to Pro · $49/mo
                  </>
                )}
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  onClick={() => setPortalOpen(true)}
                  disabled={portalLoading}
                >
                  <CreditCard className="h-4 w-4" />
                  {portalLoading ? "Loading..." : "Manage billing"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setCancelOpen(true)}
                  disabled={cancelling}
                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"
                >
                  Cancel subscription
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {!isPro && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-blue-600" />
              Why upgrade to Pro?
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-lg border p-4">
              <Crown className="h-5 w-5 text-blue-600" />
              <p className="mt-2 font-medium">Unlimited jobs</p>
              <p className="text-xs text-muted-foreground">
                Post as many roles as you need — no 3-job cap.
              </p>
            </div>
            <div className="rounded-lg border p-4">
              <Sparkles className="h-5 w-5 text-violet-600" />
              <p className="mt-2 font-medium">AI interview questions</p>
              <p className="text-xs text-muted-foreground">
                Auto-generate tailored questions for each candidate.
              </p>
            </div>
            <div className="rounded-lg border p-4">
              <ImageIcon className="h-5 w-5 text-emerald-600" />
              <p className="mt-2 font-medium">Advanced analytics</p>
              <p className="text-xs text-muted-foreground">
                Deeper insights into your hiring funnel and trends.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Cancel confirmation */}
      <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Pro subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;ll lose access to Pro features immediately, including AI interview
              questions and unlimited job postings. If you have more than 3 jobs,
              you may need to deactivate some.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Keep Pro</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancel}
              disabled={cancelling}
              className="bg-rose-600 hover:bg-rose-700"
            >
              {cancelling ? "Cancelling..." : "Cancel subscription"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Manage billing dialog (simulated) */}
      <Dialog open={portalOpen} onOpenChange={setPortalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Billing portal</DialogTitle>
            <DialogDescription>
              This is a simulated billing portal. In production, you&apos;d be redirected
              to Stripe.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-lg border p-3">
              <p className="font-medium">Current plan</p>
              <p className="text-muted-foreground">Pro · $49/month</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Next renewal</p>
              <p className="text-muted-foreground">Renews automatically each month</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Payment method</p>
              <p className="text-muted-foreground">Simulated card ending in 4242</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPortalOpen(false)}>
              Close
            </Button>
            <Button onClick={handlePortal} disabled={portalLoading}>
              {portalLoading ? "Loading..." : "Refresh portal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!isPro && (
        <p className="text-center text-xs text-muted-foreground">
          Want to post more jobs first?{" "}
          <button
            onClick={goToSettings}
            className="font-medium text-blue-600 hover:underline"
          >
            Post a job →
          </button>
        </p>
      )}
    </div>
  );
}

function Feature({ included, text }: { included: boolean; text: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
          included
            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {included ? <Check className="h-3 w-3" /> : "·"}
      </span>
      <span className={included ? "" : "text-muted-foreground line-through"}>
        {text}
      </span>
    </li>
  );
}

// ===== Notifications Tab =====

function NotificationsTab() {
  const [prefs, setPrefs] = useState({
    newApplicant: true,
    interviewScheduled: true,
    weeklySummary: false,
  });
  const [saving, setSaving] = useState(false);

  function update(key: keyof typeof prefs, value: boolean) {
    setPrefs((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    setSaving(true);
    // Simulate save (no backend)
    await new Promise((r) => setTimeout(r, 600));
    setSaving(false);
    toast.success("Notification preferences saved");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notification preferences
        </CardTitle>
        <CardDescription>
          Choose which notifications you&apos;d like to receive via email.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1">
        <NotificationRow
          title="New applicant"
          description="Get notified when a candidate applies to one of your jobs."
          checked={prefs.newApplicant}
          onChange={(v) => update("newApplicant", v)}
        />
        <Separator />
        <NotificationRow
          title="Interview scheduled"
          description="Get notified when a candidate confirms an interview time."
          checked={prefs.interviewScheduled}
          onChange={(v) => update("interviewScheduled", v)}
        />
        <Separator />
        <NotificationRow
          title="Weekly summary"
          description="Receive a weekly digest of your hiring activity."
          checked={prefs.weeklySummary}
          onChange={(v) => update("weeklySummary", v)}
        />
        <Separator />
        <div className="flex justify-end pt-4">
          <Button
            onClick={save}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save preferences"
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function NotificationRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
