"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { rankSellers } from "@/lib/matching";
import type { Profile, SellerProfile } from "@/lib/types";

const text = (formData: FormData, key: string) => String(formData.get(key) ?? "").trim();
const clean = (value: string) => value.replace(/[<>]/g, "").slice(0, 240);

async function signedInProfile() {
  const supabase = await createClient();
  if (!supabase) redirect("/?message=configure-supabase");
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");
  const { data } = await supabase.from("profiles").select("id, role, organization_id, display_name, phone").eq("id", user.id).single();
  if (!data) redirect("/connexion?message=profil-manquant");
  if (data.organization_id) {
    const { data: organization } = await supabase.from("organizations").select("active").eq("id", data.organization_id).maybeSingle();
    if (organization?.active === false) redirect("/compte-suspendu");
  }
  return { supabase, profile: data as Profile };
}

export async function signInAction(formData: FormData) {
  const supabase = await createClient();
  if (!supabase) redirect("/?message=configure-supabase");
  const email = text(formData, "email");
  const password = text(formData, "password");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect(`/connexion?message=${encodeURIComponent("Vérifie ton courriel et ton mot de passe.")}`);
  revalidatePath("/");
  redirect("/");
}

export async function signUpAction(formData: FormData) {
  const supabase = await createClient();
  if (!supabase) redirect("/?message=configure-supabase");
  const role = text(formData, "role");
  if (role !== "garage" && role !== "seller") redirect("/inscription?message=role-invalide");
  const email = text(formData, "email");
  const password = text(formData, "password");
  const organizationName = clean(text(formData, "organization_name"));
  const displayName = clean(text(formData, "display_name"));
  const phone = clean(text(formData, "phone"));
  const district = clean(text(formData, "district"));
  if (!email || password.length < 8 || !organizationName || !displayName || !phone || !district) {
    redirect("/inscription?message=champs-obligatoires");
  }
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/confirm?next=/`,
      data: { role, organization_name: organizationName, display_name: displayName, phone, district },
    },
  });
  if (error) redirect(`/inscription?message=${encodeURIComponent(error.message)}`);
  redirect("/connexion?message=Compte créé. Vérifie ton e-mail si la confirmation est activée, puis connecte-toi.");
}

export async function signOutAction() {
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  redirect("/connexion");
}

export async function createRequestAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "garage" || !profile.organization_id) redirect("/");
  const vehicleMake = clean(text(formData, "vehicle_make"));
  const vehicleOrigin = clean(text(formData, "vehicle_origin")) || null;
  const vehicleModel = clean(text(formData, "vehicle_model"));
  const partName = clean(text(formData, "part_name"));
  const district = clean(text(formData, "district"));
  const contactPhone = clean(text(formData, "contact_phone"));
  const category = clean(text(formData, "part_category"));
  if (!vehicleMake || !vehicleModel || !partName || !district || !contactPhone || !category) {
    redirect("/garage?message=champs-obligatoires");
  }

  const { data: request, error } = await supabase.from("part_requests").insert({
    garage_org_id: profile.organization_id,
    vehicle_make: vehicleMake,
    vehicle_origin: vehicleOrigin,
    vehicle_model: vehicleModel,
    vehicle_year: Number(text(formData, "vehicle_year")) || null,
    motorization: clean(text(formData, "motorization")) || null,
    part_name: partName,
    part_category: category,
    part_reference: clean(text(formData, "part_reference")) || null,
    condition_preference: text(formData, "condition_preference") || "Ouvert",
    urgency: text(formData, "urgency") || "Pas urgent",
    district,
    contact_phone: contactPhone,
    notes: clean(text(formData, "notes")) || null,
    status: "needs_admin",
    created_by: profile.id,
  }).select("id, request_number").single();
  if (error || !request) redirect(`/garage?message=${encodeURIComponent(error?.message ?? "Demande non créée")}`);

  const { data: sellers } = await supabase.from("seller_profiles").select("organization_id, display_name, makes, origins, categories, zones, active").eq("active", true);
  const candidates = rankSellers((sellers ?? []) as SellerProfile[], { make: vehicleMake, origin: vehicleOrigin, category, district }, 5);
  let routed = false;
  if (candidates.length) {
    const { error: routeError } = await supabase.from("request_matches").insert(candidates.map((seller) => ({
      request_id: request.id,
      seller_org_id: seller.organization_id,
      reason: seller.reason,
      status: "sent",
      notification_state: "manual_pending",
    })));
    if (!routeError) {
      await supabase.from("part_requests").update({ status: "routed" }).eq("id", request.id);
      routed = true;
    }
  }
  await supabase.from("request_events").insert({
    request_id: request.id,
    actor_id: profile.id,
    event_type: routed ? "request_routed" : "request_needs_admin",
    detail: routed ? `${candidates.length} vendeur(s) correspondant(s)` : "Aucun routage automatique; notification ou correspondance à traiter",
  });

  const photo = formData.get("photo");
  if (photo instanceof File && photo.size > 0 && photo.size <= 6 * 1024 * 1024 && photo.type.startsWith("image/")) {
    const extension = photo.type === "image/png" ? "png" : photo.type === "image/webp" ? "webp" : "jpg";
    const storagePath = `${request.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("request-photos").upload(storagePath, Buffer.from(await photo.arrayBuffer()), { contentType: photo.type, upsert: false });
    if (!uploadError) await supabase.from("request_photos").insert({ request_id: request.id, storage_path: storagePath });
  }
  revalidatePath("/garage");
  revalidatePath("/vendeur");
  revalidatePath("/admin");
  redirect(`/garage?created=${request.request_number}`);
}

export async function respondToRequestAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "seller" || !profile.organization_id) redirect("/");
  const requestId = text(formData, "request_id");
  const result = text(formData, "result");
  const allowed = ["in_stock", "colleague", "searching", "unavailable"];
  if (!requestId || !allowed.includes(result)) redirect("/vendeur?message=reponse-invalide");
  const { data: organization } = await supabase.from("organizations").select("name").eq("id", profile.organization_id).single();
  const payload = {
    request_id: requestId,
    seller_org_id: profile.organization_id,
    seller_name: organization?.name ?? profile.display_name,
    result,
    proposed_part: clean(text(formData, "proposed_part")) || null,
    reference: clean(text(formData, "reference")) || null,
    origin: text(formData, "origin") || null,
    condition: text(formData, "condition") || null,
    price_amount: Number(text(formData, "price_amount")) || null,
    price_type: text(formData, "price_type") || null,
    availability: clean(text(formData, "availability")) || null,
    location: clean(text(formData, "location")) || null,
    warranty: clean(text(formData, "warranty")) || null,
    compatibility_check: text(formData, "compatibility_check") || "unconfirmed",
  };
  const { error } = await supabase.from("offers").upsert(payload, { onConflict: "request_id,seller_org_id" });
  if (error) redirect(`/vendeur?message=${encodeURIComponent(error.message)}`);
  await supabase.from("request_matches").update({ status: result === "searching" || result === "colleague" ? "searching" : "responded", responded_at: new Date().toISOString() }).eq("request_id", requestId).eq("seller_org_id", profile.organization_id);
  await supabase.from("request_events").insert({ request_id: requestId, actor_id: profile.id, event_type: "seller_responded", detail: result });
  revalidatePath("/vendeur");
  revalidatePath("/garage");
  revalidatePath("/admin");
  redirect("/vendeur?message=reponse-enregistree");
}

export async function declineRequestAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "seller" || !profile.organization_id) redirect("/");
  const requestId = text(formData, "request_id");
  await supabase.from("request_matches").update({ status: "declined", responded_at: new Date().toISOString() }).eq("request_id", requestId).eq("seller_org_id", profile.organization_id);
  await supabase.from("request_events").insert({ request_id: requestId, actor_id: profile.id, event_type: "seller_declined", detail: "Vendeur indisponible" });
  revalidatePath("/vendeur");
  redirect("/vendeur?message=demande-declinee");
}

export async function closeRequestAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "garage" || !profile.organization_id) redirect("/");
  const requestId = text(formData, "request_id");
  const outcome = text(formData, "outcome");
  const allowed = ["found", "no_result", "price", "delay", "compatibility", "cancelled", "unknown"];
  if (!allowed.includes(outcome)) redirect("/garage?message=resultat-invalide");
  await supabase.from("part_requests").update({ outcome, status: outcome === "cancelled" ? "cancelled" : "closed" }).eq("id", requestId).eq("garage_org_id", profile.organization_id);
  await supabase.from("request_events").insert({ request_id: requestId, actor_id: profile.id, event_type: "garage_closed_request", detail: outcome });
  revalidatePath("/garage");
  revalidatePath("/admin");
  redirect("/garage?message=demande-cloturee");
}

export async function routeRequestAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "admin") redirect("/");
  const requestId = text(formData, "request_id");
  const sellerOrgId = text(formData, "seller_org_id");
  const { data: seller } = await supabase.from("seller_profiles").select("display_name").eq("organization_id", sellerOrgId).single();
  if (!seller) redirect("/admin?message=vendeur-introuvable");
  const { error } = await supabase.from("request_matches").upsert({
    request_id: requestId,
    seller_org_id: sellerOrgId,
    reason: "Orientation manuelle par l’administration",
    status: "sent",
    notification_state: "manual_pending",
  }, { onConflict: "request_id,seller_org_id" });
  if (error) redirect(`/admin?message=${encodeURIComponent(error.message)}`);
  await supabase.from("part_requests").update({ status: "routed" }).eq("id", requestId);
  await supabase.from("request_events").insert({ request_id: requestId, actor_id: profile.id, event_type: "admin_routed_request", detail: seller.display_name });
  revalidatePath("/admin");
  revalidatePath("/vendeur");
  redirect("/admin?message=demande-orientee");
}

export async function adminUpdateSellerProfileAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "admin") redirect("/");
  const organizationId = text(formData, "organization_id");
  const list = (key: string) => text(formData, key).split(",").map((item) => clean(item.trim())).filter(Boolean);
  const { error } = await supabase.from("seller_profiles").update({
    makes: list("makes"), origins: list("origins"), categories: list("categories"), zones: list("zones"),
    active: text(formData, "active") === "true", updated_at: new Date().toISOString(),
  }).eq("organization_id", organizationId);
  if (error) redirect(`/admin?message=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin");
  revalidatePath("/vendeur");
  redirect("/admin?message=profil-vendeur-enregistre");
}

export async function adminUpdateGarageAccessAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "admin") redirect("/");
  const organizationId = text(formData, "organization_id");
  const active = text(formData, "active") === "true";
  const { error } = await supabase.from("organizations").update({ active }).eq("id", organizationId).eq("kind", "garage");
  if (error) redirect(`/admin?message=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin");
  revalidatePath("/garage");
  redirect("/admin?message=acces-garage-mis-a-jour");
}

export async function markManualNotificationSentAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "admin") redirect("/");
  const matchId = text(formData, "match_id");
  const { error } = await supabase.from("request_matches").update({ notification_state: "sent", notification_sent_at: new Date().toISOString() }).eq("id", matchId);
  if (error) redirect(`/admin?message=${encodeURIComponent(error.message)}`);
  revalidatePath("/admin");
  redirect("/admin?message=notification-enregistree");
}

export async function adminUpdateRequestAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "admin") redirect("/");
  const requestId = text(formData, "request_id");
  const { error } = await supabase.from("part_requests").update({
    vehicle_make: clean(text(formData, "vehicle_make")),
    vehicle_origin: clean(text(formData, "vehicle_origin")) || null,
    vehicle_model: clean(text(formData, "vehicle_model")),
    vehicle_year: Number(text(formData, "vehicle_year")) || null,
    part_name: clean(text(formData, "part_name")),
    part_category: clean(text(formData, "part_category")),
    district: clean(text(formData, "district")),
    status: "needs_admin",
  }).eq("id", requestId);
  if (error) redirect(`/admin?message=${encodeURIComponent(error.message)}`);
  await supabase.from("request_events").insert({ request_id: requestId, actor_id: profile.id, event_type: "admin_updated_request", detail: "Informations précisées après confirmation avec le garage" });
  revalidatePath("/admin");
  redirect("/admin?message=demande-mise-a-jour");
}

export async function updateSellerSpecialtiesAction(formData: FormData) {
  const { supabase, profile } = await signedInProfile();
  if (profile.role !== "seller" || !profile.organization_id) redirect("/");
  const list = (key: string) => text(formData, key).split(",").map((item) => clean(item.trim())).filter(Boolean);
  const { error } = await supabase.from("seller_profiles").update({
    makes: list("makes"), origins: list("origins"), categories: list("categories"), zones: list("zones"), updated_at: new Date().toISOString(),
  }).eq("organization_id", profile.organization_id);
  if (error) redirect(`/vendeur?message=${encodeURIComponent(error.message)}`);
  revalidatePath("/vendeur");
  redirect("/vendeur?message=profil-enregistre");
}
