"use client";

import { useState } from "react";
import {
  User,
  Bell,
  AlertTriangle,
  LogOut,
  Mail,
  Calendar,
  Briefcase,
  Shield,
  Trash2,
  Check,
  Globe,
} from "lucide-react";
import { toast } from "sonner";

import { useAppStore } from "@/stores/app-store";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface NotificationPrefs {
  applicationUpdates: boolean;
  interviewReminders: boolean;
  jobRecommendations: boolean;
  productNews: boolean;
}

const PREFS_KEY = "hireflow_notification_prefs";
const NAME_OVERRIDE_KEY = "hireflow_profile_overrides";

const DEFAULT_PREFS: NotificationPrefs = {
  applicationUpdates: true,
  interviewReminders: true,
  jobRecommendations: true,
  productNews: false,
};

function loadPrefs(): NotificationPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<NotificationPrefs>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

function savePrefs(p: NotificationPrefs): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PREFS_KEY, JSON.stringify(p));
}

function loadNameOverride(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem(NAME_OVERRIDE_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as { name?: string };
    return parsed.name ?? "";
  } catch {
    return "";
  }
}

function saveNameOverride(name: string): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(NAME_OVERRIDE_KEY);
    const existing = raw ? JSON.parse(raw) : {};
    const next = { ...existing, name };
    window.localStorage.setItem(NAME_OVERRIDE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("hireflow:overrides-change"));
  } catch {
    /* ignore */
  }
}

export function CandidateSettingsView() {
  const candidate = useAppStore((s) => s.candidate);
  const logout = useAppStore((s) => s.logout);

  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadPrefs());
  const [nameOverride, setNameOverride] = useState<string>(() =>
    loadNameOverride(),
  );
  const [draftName, setDraftName] = useState<string>(
    () => loadNameOverride() || candidate?.name || "",
  );

  function togglePref<K extends keyof NotificationPrefs>(
    key: K,
  ): void {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    savePrefs(next);
    toast.success("Notification preference saved", {
      description: `${labelFor(key)}: ${next[key] ? "On" : "Off"}`,
    });
  }

  function saveName(): void {
    const trimmed = draftName.trim();
    if (!trimmed) {
      toast.error("Name can't be empty.");
      return;
    }
    saveNameOverride(trimmed);
    setNameOverride(trimmed);
    toast.success("Display name saved", {
      description: "Updates locally across the app.",
    });
  }

  function handleDelete(): void {
    toast.info("Account deletion is not available in this demo", {
      description: "Logging you out instead.",
    });
    void logout();
  }

  const displayName = nameOverride || candidate?.name || "—";

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your account, notifications, and preferences.
        </p>
      </div>

      <Tabs defaultValue="account" className="mt-6">
        <TabsList>
          <TabsTrigger value="account">
            <User className="h-3.5 w-3.5" /> Account
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-3.5 w-3.5" /> Notifications
          </TabsTrigger>
          <TabsTrigger value="danger">
            <AlertTriangle className="h-3.5 w-3.5" /> Danger Zone
          </TabsTrigger>
        </TabsList>

        {/* Account tab */}
        <TabsContent value="account" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Account information</CardTitle>
              <CardDescription>
                Update your display name. Email is read-only.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="settings-name" className="text-xs font-medium">
                  Display name
                </Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="settings-name"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700"
                    onClick={saveName}
                    disabled={
                      !draftName.trim() || draftName.trim() === displayName
                    }
                  >
                    <Check className="h-4 w-4" /> Save
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Stored locally — syncs to the server in a future release.
                </p>
              </div>

              <Separator />

              <div className="space-y-2">
                <Label className="text-xs font-medium">Email address</Label>
                <div className="flex items-center gap-2">
                  <Input
                    value={candidate?.email ?? ""}
                    readOnly
                    disabled
                    className="bg-muted/40"
                  />
                  <Badge variant="outline" className="text-muted-foreground">
                    <Mail className="h-3 w-3" /> Read-only
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label className="text-xs font-medium">Member since</Label>
                  <p className="mt-1 text-sm">
                    {candidate?.createdAt
                      ? new Date(candidate.createdAt).toLocaleDateString(
                          "en-US",
                          { year: "numeric", month: "long", day: "numeric" },
                        )
                      : "—"}
                  </p>
                </div>
                <div>
                  <Label className="text-xs font-medium">Role</Label>
                  <p className="mt-1 text-sm">Candidate</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Session</CardTitle>
              <CardDescription>
                Sign out of your HireFlow account on this device.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                className="border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 dark:hover:bg-rose-950"
                onClick={() => {
                  void logout();
                  toast.success("Signed out");
                }}
              >
                <LogOut className="h-4 w-4" /> Log out
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications tab */}
        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Notification preferences
              </CardTitle>
              <CardDescription>
                Choose which updates you want to receive. Saved locally.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              <PrefRow
                icon={Mail}
                title="Application status updates"
                description="Get notified when a company moves your application forward."
                checked={prefs.applicationUpdates}
                onChange={() => togglePref("applicationUpdates")}
              />
              <PrefRow
                icon={Calendar}
                title="Interview reminders"
                description="Receive a reminder 24 hours before each scheduled interview."
                checked={prefs.interviewReminders}
                onChange={() => togglePref("interviewReminders")}
              />
              <PrefRow
                icon={Briefcase}
                title="Job recommendations"
                description="Weekly digest of new jobs matched to your profile."
                checked={prefs.jobRecommendations}
                onChange={() => togglePref("jobRecommendations")}
              />
              <PrefRow
                icon={Globe}
                title="Product news & tips"
                description="Occasional updates about new HireFlow features."
                checked={prefs.productNews}
                onChange={() => togglePref("productNews")}
              />
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-emerald-50/40 dark:border-emerald-900 dark:bg-emerald-950/20">
            <CardContent className="flex items-start gap-3 p-4">
              <Shield className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-xs text-emerald-800 dark:text-emerald-300">
                We never share your contact information. You can change these
                preferences anytime.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Danger Zone tab */}
        <TabsContent value="danger" className="space-y-4">
          <Card className="border-rose-200 dark:border-rose-900">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-rose-700 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4" /> Danger Zone
              </CardTitle>
              <CardDescription>
                Irreversible account actions. Proceed with caution.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col gap-4 rounded-lg border border-rose-200 bg-rose-50/40 p-4 dark:border-rose-900 dark:bg-rose-950/20 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">
                    Delete account
                  </p>
                  <p className="mt-1 text-xs text-rose-700/80 dark:text-rose-300/80">
                    Permanently remove your account, applications, and
                    profile. This action cannot be undone.
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="destructive"
                      className="shrink-0 bg-rose-600 hover:bg-rose-700"
                    >
                      <Trash2 className="h-4 w-4" /> Delete account
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Delete your account?
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        This demo does not support permanent account
                        deletion. We'll sign you out and clear your local
                        session instead. Your stored data on the server will
                        remain.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-rose-600 hover:bg-rose-700"
                        onClick={handleDelete}
                      >
                        Continue
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function labelFor(key: keyof NotificationPrefs): string {
  switch (key) {
    case "applicationUpdates":
      return "Application updates";
    case "interviewReminders":
      return "Interview reminders";
    case "jobRecommendations":
      return "Job recommendations";
    case "productNews":
      return "Product news";
  }
}

function PrefRow({
  icon: Icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <Icon className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        className="data-[state=checked]:bg-emerald-600"
      />
    </div>
  );
}
