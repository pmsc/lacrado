
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "domain_registrations": {
                  Row: {
                    "auto_renew": boolean,"cost_cents": number | null,"created_at": string,"currency": string,"domain": string,"event_domain_id": string | null,"id": string,"included_until": string | null,"notes": string | null,"price_cents": number | null,"purchased_at": string | null,"registrar": string,"renews_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auto_renew"?: boolean,"cost_cents"?: number | null,"created_at"?: string,"currency"?: string,"domain": string,"event_domain_id"?: string | null,"id"?: string,"included_until"?: string | null,"notes"?: string | null,"price_cents"?: number | null,"purchased_at"?: string | null,"registrar": string,"renews_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "auto_renew"?: boolean,"cost_cents"?: number | null,"created_at"?: string,"currency"?: string,"domain"?: string,"event_domain_id"?: string | null,"id"?: string,"included_until"?: string | null,"notes"?: string | null,"price_cents"?: number | null,"purchased_at"?: string | null,"registrar"?: string,"renews_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "domain_registrations_event_domain_id_fkey"
      columns: ["event_domain_id"]
isOneToOne: false
      referencedRelation: "event_domains"
      referencedColumns: ["id"]
    }
                  ]
                },"event_domains": {
                  Row: {
                    "created_at": string,"domain": string,"event_id": string,"id": string,"is_primary": boolean,"last_checked_at": string | null,"redirect_to_primary": boolean,"status": Database["public"]['Enums']["domain_status"],"updated_at": string,"vercel": NonNullable<Json>,"verification": NonNullable<Json>,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"domain": string,"event_id": string,"id"?: string,"is_primary"?: boolean,"last_checked_at"?: string | null,"redirect_to_primary"?: boolean,"status"?: Database["public"]['Enums']["domain_status"],"updated_at"?: string,"vercel"?: NonNullable<Json>,"verification"?: NonNullable<Json>,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"domain"?: string,"event_id"?: string,"id"?: string,"is_primary"?: boolean,"last_checked_at"?: string | null,"redirect_to_primary"?: boolean,"status"?: Database["public"]['Enums']["domain_status"],"updated_at"?: string,"vercel"?: NonNullable<Json>,"verification"?: NonNullable<Json>,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_domains_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_forms": {
                  Row: {
                    "capacity": number | null,"closes_at": string | null,"created_at": string,"event_id": string,"id": string,"is_active": boolean,"key": string,"kind": Database["public"]['Enums']["form_kind"],"opens_at": string | null,"schema": NonNullable<Json>,"settings": NonNullable<Json>,"sort_order": number,"title": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacity"?: number | null,"closes_at"?: string | null,"created_at"?: string,"event_id": string,"id"?: string,"is_active"?: boolean,"key": string,"kind"?: Database["public"]['Enums']["form_kind"],"opens_at"?: string | null,"schema"?: NonNullable<Json>,"settings"?: NonNullable<Json>,"sort_order"?: number,"title"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "capacity"?: number | null,"closes_at"?: string | null,"created_at"?: string,"event_id"?: string,"id"?: string,"is_active"?: boolean,"key"?: string,"kind"?: Database["public"]['Enums']["form_kind"],"opens_at"?: string | null,"schema"?: NonNullable<Json>,"settings"?: NonNullable<Json>,"sort_order"?: number,"title"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_forms_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_internal": {
                  Row: {
                    "agreed_price_cents": number | null,"client_contact": NonNullable<Json>,"event_id": string,"notes": string | null,"page_password_hash": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_price_cents"?: number | null,"client_contact"?: NonNullable<Json>,"event_id": string,"notes"?: string | null,"page_password_hash"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "agreed_price_cents"?: number | null,"client_contact"?: NonNullable<Json>,"event_id"?: string,"notes"?: string | null,"page_password_hash"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_internal_event_id_fkey"
      columns: ["event_id"]
isOneToOne: true
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_members": {
                  Row: {
                    "created_at": string,"event_id": string,"role": Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id": string,"role"?: Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string,"role"?: Database["public"]['Enums']["member_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_members_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_photos": {
                  Row: {
                    "caption": string | null,"created_at": string,"created_by": string | null,"event_id": string,"id": string,"path": string,"sort": number
                  }
                  ComputedFields: never
                  Insert: {
                    "caption"?: string | null,"created_at"?: string,"created_by"?: string | null,"event_id": string,"id"?: string,"path": string,"sort"?: number
                  }
                  Update: {
                    "caption"?: string | null,"created_at"?: string,"created_by"?: string | null,"event_id"?: string,"id"?: string,"path"?: string,"sort"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_photos_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_revisions": {
                  Row: {
                    "completed_at": string | null,"event_id": string,"id": string,"is_extra": boolean,"notes": string | null,"requested_at": string,"round": number
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"event_id": string,"id"?: string,"is_extra"?: boolean,"notes"?: string | null,"requested_at"?: string,"round": number
                  }
                  Update: {
                    "completed_at"?: string | null,"event_id"?: string,"id"?: string,"is_extra"?: boolean,"notes"?: string | null,"requested_at"?: string,"round"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_revisions_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_types": {
                  Row: {
                    "created_at": string,"default_blocks": NonNullable<Json>,"default_form_kind": Database["public"]['Enums']["form_kind"],"default_rsvp_schema": NonNullable<Json>,"description": NonNullable<Json>,"field_schema": NonNullable<Json>,"icon": string | null,"id": string,"is_active": boolean,"name": NonNullable<Json>,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_blocks"?: NonNullable<Json>,"default_form_kind"?: Database["public"]['Enums']["form_kind"],"default_rsvp_schema"?: NonNullable<Json>,"description"?: NonNullable<Json>,"field_schema"?: NonNullable<Json>,"icon"?: string | null,"id"?: string,"is_active"?: boolean,"name": NonNullable<Json>,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_blocks"?: NonNullable<Json>,"default_form_kind"?: Database["public"]['Enums']["form_kind"],"default_rsvp_schema"?: NonNullable<Json>,"description"?: NonNullable<Json>,"field_schema"?: NonNullable<Json>,"icon"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: NonNullable<Json>,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"events": {
                  Row: {
                    "blocks": NonNullable<Json>,"created_at": string,"created_by": string | null,"data_purged_at": string | null,"data_retention_until": string | null,"default_locale": string,"details": NonNullable<Json>,"ends_at": string | null,"event_type_id": string,"features": NonNullable<Json>,"id": string,"locales": (string)[],"online_until": string | null,"package_id": string | null,"published_at": string | null,"rsvp_deadline": string | null,"settings": NonNullable<Json>,"slug": string,"starts_at": string | null,"status": Database["public"]['Enums']["event_status"],"theme_id": string | null,"theme_overrides": NonNullable<Json>,"timezone": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocks"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"data_purged_at"?: string | null,"data_retention_until"?: string | null,"default_locale"?: string,"details"?: NonNullable<Json>,"ends_at"?: string | null,"event_type_id": string,"features"?: NonNullable<Json>,"id"?: string,"locales"?: (string)[],"online_until"?: string | null,"package_id"?: string | null,"published_at"?: string | null,"rsvp_deadline"?: string | null,"settings"?: NonNullable<Json>,"slug": string,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["event_status"],"theme_id"?: string | null,"theme_overrides"?: NonNullable<Json>,"timezone"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "blocks"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"data_purged_at"?: string | null,"data_retention_until"?: string | null,"default_locale"?: string,"details"?: NonNullable<Json>,"ends_at"?: string | null,"event_type_id"?: string,"features"?: NonNullable<Json>,"id"?: string,"locales"?: (string)[],"online_until"?: string | null,"package_id"?: string | null,"published_at"?: string | null,"rsvp_deadline"?: string | null,"settings"?: NonNullable<Json>,"slug"?: string,"starts_at"?: string | null,"status"?: Database["public"]['Enums']["event_status"],"theme_id"?: string | null,"theme_overrides"?: NonNullable<Json>,"timezone"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_event_type_id_fkey"
      columns: ["event_type_id"]
isOneToOne: false
      referencedRelation: "event_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_theme_id_fkey"
      columns: ["theme_id"]
isOneToOne: false
      referencedRelation: "themes"
      referencedColumns: ["id"]
    }
                  ]
                },"guest_groups": {
                  Row: {
                    "created_at": string,"event_id": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_id": string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"event_id"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guest_groups_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"guests": {
                  Row: {
                    "created_at": string,"email": string | null,"event_id": string,"group_id": string | null,"id": string,"last_opened_at": string | null,"locale": string | null,"max_party": number,"name": string,"notes": string | null,"open_count": number,"opened_at": string | null,"phone": string | null,"reminded_at": string | null,"token": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email"?: string | null,"event_id": string,"group_id"?: string | null,"id"?: string,"last_opened_at"?: string | null,"locale"?: string | null,"max_party"?: number,"name": string,"notes"?: string | null,"open_count"?: number,"opened_at"?: string | null,"phone"?: string | null,"reminded_at"?: string | null,"token"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string | null,"event_id"?: string,"group_id"?: string | null,"id"?: string,"last_opened_at"?: string | null,"locale"?: string | null,"max_party"?: number,"name"?: string,"notes"?: string | null,"open_count"?: number,"opened_at"?: string | null,"phone"?: string | null,"reminded_at"?: string | null,"token"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guests_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guests_group_id_fkey"
      columns: ["group_id"]
isOneToOne: false
      referencedRelation: "guest_groups"
      referencedColumns: ["id"]
    }
                  ]
                },"leads": {
                  Row: {
                    "consent_at": string | null,"created_at": string,"email": string,"event_date": string | null,"event_type_slug": string | null,"id": string,"locale": string,"message": string | null,"name": string,"package_slug": string | null,"phone": string | null,"source": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "consent_at"?: string | null,"created_at"?: string,"email": string,"event_date"?: string | null,"event_type_slug"?: string | null,"id"?: string,"locale"?: string,"message"?: string | null,"name": string,"package_slug"?: string | null,"phone"?: string | null,"source"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "consent_at"?: string | null,"created_at"?: string,"email"?: string,"event_date"?: string | null,"event_type_slug"?: string | null,"id"?: string,"locale"?: string,"message"?: string | null,"name"?: string,"package_slug"?: string | null,"phone"?: string | null,"source"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"packages": {
                  Row: {
                    "created_at": string,"currency": string,"description": NonNullable<Json>,"features": NonNullable<Json>,"id": string,"is_active": boolean,"name": NonNullable<Json>,"online_months": number,"price_cents": number | null,"price_label": NonNullable<Json>,"revision_rounds": number | null,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: string,"description"?: NonNullable<Json>,"features"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"name": NonNullable<Json>,"online_months": number,"price_cents"?: number | null,"price_label"?: NonNullable<Json>,"revision_rounds"?: number | null,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: string,"description"?: NonNullable<Json>,"features"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"name"?: NonNullable<Json>,"online_months"?: number,"price_cents"?: number | null,"price_label"?: NonNullable<Json>,"revision_rounds"?: number | null,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"page_views": {
                  Row: {
                    "day": string,"event_id": string,"views": number
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"event_id": string,"views"?: number
                  }
                  Update: {
                    "day"?: string,"event_id"?: string,"views"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "page_views_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string | null,"id": string,"locale": string,"role": Database["public"]['Enums']["user_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"locale"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"locale"?: string,"role"?: Database["public"]['Enums']["user_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"submission_tokens": {
                  Row: {
                    "created_at": string,"expires_at": string,"submission_id": string,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at": string,"submission_id": string,"token_hash": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"submission_id"?: string,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_tokens_submission_id_fkey"
      columns: ["submission_id"]
isOneToOne: true
      referencedRelation: "submissions"
      referencedColumns: ["id"]
    }
                  ]
                },"submissions": {
                  Row: {
                    "attending": boolean | null,"consent_at": string | null,"created_at": string,"created_by": string | null,"data": NonNullable<Json>,"deleted_at": string | null,"event_id": string,"form_id": string,"guest_id": string | null,"id": string,"locale": string | null,"origin": Database["public"]['Enums']["submission_origin"],"party_size": number | null,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "attending"?: boolean | null,"consent_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"data"?: NonNullable<Json>,"deleted_at"?: string | null,"event_id": string,"form_id": string,"guest_id"?: string | null,"id"?: string,"locale"?: string | null,"origin"?: Database["public"]['Enums']["submission_origin"],"party_size"?: number | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "attending"?: boolean | null,"consent_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"data"?: NonNullable<Json>,"deleted_at"?: string | null,"event_id"?: string,"form_id"?: string,"guest_id"?: string | null,"id"?: string,"locale"?: string | null,"origin"?: Database["public"]['Enums']["submission_origin"],"party_size"?: number | null,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "submissions_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "submissions_form_id_event_id_fkey"
      columns: ["form_id","event_id"]
isOneToOne: false
      referencedRelation: "event_forms"
      referencedColumns: ["id","event_id"]
    },{
      foreignKeyName: "submissions_guest_id_fkey"
      columns: ["guest_id"]
isOneToOne: false
      referencedRelation: "guests"
      referencedColumns: ["id"]
    }
                  ]
                },"themes": {
                  Row: {
                    "created_at": string,"event_type_id": string | null,"id": string,"is_active": boolean,"is_custom": boolean,"name": NonNullable<Json>,"preview_image_path": string | null,"slug": string,"sort_order": number,"tokens": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"event_type_id"?: string | null,"id"?: string,"is_active"?: boolean,"is_custom"?: boolean,"name": NonNullable<Json>,"preview_image_path"?: string | null,"slug": string,"sort_order"?: number,"tokens": NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"event_type_id"?: string | null,"id"?: string,"is_active"?: boolean,"is_custom"?: boolean,"name"?: NonNullable<Json>,"preview_image_path"?: string | null,"slug"?: string,"sort_order"?: number,"tokens"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "themes_event_type_id_fkey"
      columns: ["event_type_id"]
isOneToOne: false
      referencedRelation: "event_types"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "form_seats_used":
{ Args: { "p_exclude"?: string,"p_form_id": string }; Returns: number
                           },
"form_window_state":
{ Args: { "e": Omit<Database["public"]['Tables']["events"]['Row'], Database["public"]['Tables']["events"]['ComputedFields']>,"f": Omit<Database["public"]['Tables']["event_forms"]['Row'], Database["public"]['Tables']["event_forms"]['ComputedFields']> }; Returns: string
                           },
"get_public_event":
{ Args: { "p_password"?: string,"p_slug": string }; Returns: Json
                           },
"get_submission_by_token":
{ Args: { "p_token_hash": string }; Returns: Json
                           },
"guest_open":
{ Args: { "p_slug": string,"p_token": string,"p_track"?: boolean }; Returns: Json
                           },
"is_event_host":
{ Args: { "p_event_id": string }; Returns: boolean
                           },
"is_event_member":
{ Args: { "p_event_id": string }; Returns: boolean
                           },
"is_owner":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"is_reserved_slug":
{ Args: { "slug": string }; Returns: boolean
                           },
"is_valid_locale_list":
{ Args: { "locales": (string)[] }; Returns: boolean
                           },
"is_valid_slug":
{ Args: { "slug": string }; Returns: boolean
                           },
"purge_event_data":
{ Args: { "p_event_id": string }; Returns: Json
                           },
"reserved_slugs":
{ Args: Record<PropertyKey, never>; Returns: (string)[]
                           },
"resolve_custom_domain":
{ Args: { "p_host": string }; Returns: Json
                           },
"set_event_password":
{ Args: { "p_event_id": string,"p_password": string }; Returns: undefined
                           },
"submit_form":
{ Args: { "p_attending": boolean,"p_consent": boolean,"p_data": Json,"p_form_key": string,"p_guest_token"?: string,"p_locale": string,"p_party_size": number,"p_password"?: string,"p_slug": string,"p_token_expires_at": string,"p_token_hash": string }; Returns: Json
                           },
"track_view":
{ Args: { "p_slug": string }; Returns: undefined
                           },
"update_event_settings":
{ Args: { "p_event_id": string,"p_settings": Json }; Returns: Json
                           },
"update_submission_by_token":
{ Args: { "p_attending": boolean,"p_data": Json,"p_party_size": number,"p_token_hash": string }; Returns: Json
                           }
          }
          Enums: {
            "domain_status": "pending"|"verifying"|"active"|"error"|"removed","event_status": "draft"|"published"|"closed"|"archived","form_kind": "rsvp"|"registration"|"custom","member_role": "host"|"viewer","submission_origin": "guest"|"admin","user_role": "owner"|"client"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "domain_status": ["pending", "verifying", "active", "error", "removed"],"event_status": ["draft", "published", "closed", "archived"],"form_kind": ["rsvp", "registration", "custom"],"member_role": ["host", "viewer"],"submission_origin": ["guest", "admin"],"user_role": ["owner", "client"]
          }
        }
} as const
