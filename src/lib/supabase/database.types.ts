
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "chat_messages": {
                  Row: {
                    "chat_id": string,"content": string,"created_at": string,"id": string,"org_id": string,"role": string,"user_id": string,"visuals": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "chat_id": string,"content"?: string,"created_at"?: string,"id"?: string,"org_id": string,"role": string,"user_id"?: string,"visuals"?: NonNullable<Json>
                  }
                  Update: {
                    "chat_id"?: string,"content"?: string,"created_at"?: string,"id"?: string,"org_id"?: string,"role"?: string,"user_id"?: string,"visuals"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "chat_messages_chat_id_fkey"
      columns: ["chat_id"]
isOneToOne: false
      referencedRelation: "chats"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chat_messages_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"chats": {
                  Row: {
                    "created_at": string,"dataset_id": string | null,"id": string,"org_id": string,"title": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dataset_id"?: string | null,"id"?: string,"org_id": string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"dataset_id"?: string | null,"id"?: string,"org_id"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "chats_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: false
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "chats_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"automation_runs": {
                  Row: {
                    "automation_id": string,"id": string,"message": string | null,"org_id": string,"ran_at": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "automation_id": string,"id"?: string,"message"?: string | null,"org_id": string,"ran_at"?: string,"status": string
                  }
                  Update: {
                    "automation_id"?: string,"id"?: string,"message"?: string | null,"org_id"?: string,"ran_at"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "automation_runs_automation_id_fkey"
      columns: ["automation_id"]
isOneToOne: false
      referencedRelation: "automations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "automation_runs_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"automations": {
                  Row: {
                    "condition": Json | null,"created_at": string,"created_by": string | null,"dataset_id": string,"enabled": boolean,"id": string,"kind": string,"last_run_at": string | null,"last_status": string | null,"name": string,"next_run_at": string,"options": NonNullable<Json>,"org_id": string,"recipients": string[],"schedule": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "condition"?: Json | null,"created_at"?: string,"created_by"?: string | null,"dataset_id": string,"enabled"?: boolean,"id"?: string,"kind": string,"last_run_at"?: string | null,"last_status"?: string | null,"name": string,"next_run_at": string,"options"?: NonNullable<Json>,"org_id": string,"recipients": string[],"schedule": NonNullable<Json>
                  }
                  Update: {
                    "condition"?: Json | null,"created_at"?: string,"created_by"?: string | null,"dataset_id"?: string,"enabled"?: boolean,"id"?: string,"kind"?: string,"last_run_at"?: string | null,"last_status"?: string | null,"name"?: string,"next_run_at"?: string,"options"?: NonNullable<Json>,"org_id"?: string,"recipients"?: string[],"schedule"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "automations_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: false
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "automations_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"app_connections": {
                  Row: {
                    "app": string,"config": NonNullable<Json>,"created_at": string,"created_by": string | null,"id": string,"name": string,"org_id": string,"secret_encrypted": string
                  }
                  ComputedFields: never
                  Insert: {
                    "app": string,"config"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name": string,"org_id": string,"secret_encrypted": string
                  }
                  Update: {
                    "app"?: string,"config"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name"?: string,"org_id"?: string,"secret_encrypted"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "app_connections_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"connections": {
                  Row: {
                    "ca_cert": string | null,"created_at": string,"created_by": string | null,"database": string,"engine": string,"host": string,"id": string,"name": string,"org_id": string,"password_encrypted": string,"port": number,"ssl_mode": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ca_cert"?: string | null,"created_at"?: string,"created_by"?: string | null,"database": string,"engine": string,"host": string,"id"?: string,"name": string,"org_id": string,"password_encrypted": string,"port": number,"ssl_mode"?: string,"username": string
                  }
                  Update: {
                    "ca_cert"?: string | null,"created_at"?: string,"created_by"?: string | null,"database"?: string,"engine"?: string,"host"?: string,"id"?: string,"name"?: string,"org_id"?: string,"password_encrypted"?: string,"port"?: number,"ssl_mode"?: string,"username"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "connections_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"dashboards": {
                  Row: {
                    "created_at": string,"created_by": string | null,"dataset_id": string | null,"id": string,"layout": NonNullable<Json>,"name": string,"org_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"dataset_id"?: string | null,"id"?: string,"layout"?: NonNullable<Json>,"name": string,"org_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"dataset_id"?: string | null,"id"?: string,"layout"?: NonNullable<Json>,"name"?: string,"org_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dashboards_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: true
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dashboards_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"dataset_metrics": {
                  Row: {
                    "created_at": string,"dataset_id": string,"format": string,"formula": string,"id": string,"name": string,"org_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dataset_id": string,"format"?: string,"formula": string,"id"?: string,"name": string,"org_id": string
                  }
                  Update: {
                    "created_at"?: string,"dataset_id"?: string,"format"?: string,"formula"?: string,"id"?: string,"name"?: string,"org_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "dataset_metrics_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: false
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "dataset_metrics_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"datasets": {
                  Row: {
                    "inbound_token": string | null,"analysis": Json | null,"analyzed_at": string | null,"column_count": number,"columns": NonNullable<Json>,"created_at": string,"created_by": string | null,"file_name": string,"file_path": string,"file_size": number,"file_type": string,"id": string,"name": string,"org_id": string,"preview": NonNullable<Json>,"row_count": number,"source": NonNullable<Json>,"status": Database["public"]['Enums']["dataset_status"],"synced_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "inbound_token"?: string | null,"analysis"?: Json | null,"analyzed_at"?: string | null,"column_count"?: number,"columns"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"file_name": string,"file_path": string,"file_size": number,"file_type": string,"id"?: string,"name": string,"org_id": string,"preview"?: NonNullable<Json>,"row_count"?: number,"source"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["dataset_status"],"synced_at"?: string | null
                  }
                  Update: {
                    "inbound_token"?: string | null,"analysis"?: Json | null,"analyzed_at"?: string | null,"column_count"?: number,"columns"?: NonNullable<Json>,"created_at"?: string,"created_by"?: string | null,"file_name"?: string,"file_path"?: string,"file_size"?: number,"file_type"?: string,"id"?: string,"name"?: string,"org_id"?: string,"preview"?: NonNullable<Json>,"row_count"?: number,"source"?: NonNullable<Json>,"status"?: Database["public"]['Enums']["dataset_status"],"synced_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "datasets_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"members": {
                  Row: {
                    "created_at": string,"org_id": string,"role": Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"org_id": string,"role"?: Database["public"]['Enums']["member_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"org_id"?: string,"role"?: Database["public"]['Enums']["member_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "members_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"invites": {
                  Row: {
                    "created_at": string,"email": string,"expires_at": string,"id": string,"invited_by": string | null,"org_id": string,"role": Database["public"]["Enums"]["member_role"],"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"org_id": string,"role"?: Database["public"]["Enums"]["member_role"],"token"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string | null,"org_id"?: string,"role"?: Database["public"]["Enums"]["member_role"],"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invites_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"org_ai_settings": {
                  Row: {
                    "groq_key_encrypted": string | null,"key_hint": string | null,"model": string | null,"org_id": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "groq_key_encrypted"?: string | null,"key_hint"?: string | null,"model"?: string | null,"org_id": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "groq_key_encrypted"?: string | null,"key_hint"?: string | null,"model"?: string | null,"org_id"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "org_ai_settings_org_id_fkey"
      columns: ["org_id"]
isOneToOne: true
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"organizations": {
                  Row: {
                    "ai_context": string | null,"created_at": string,"created_by": string | null,"id": string,"name": string,"plan": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ai_context"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name": string,"plan"?: string
                  }
                  Update: {
                    "ai_context"?: string | null,"created_at"?: string,"created_by"?: string | null,"id"?: string,"name"?: string,"plan"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"email": string,"full_name": string | null,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"email": string,"full_name"?: string | null,"id": string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"report_shares": {
                  Row: {
                    "created_at": string,"created_by": string | null,"dataset_id": string,"expires_at": string | null,"id": string,"org_id": string,"snapshot": NonNullable<Json>,"token": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"dataset_id": string,"expires_at"?: string | null,"id"?: string,"org_id": string,"snapshot": NonNullable<Json>,"token"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"dataset_id"?: string,"expires_at"?: string | null,"id"?: string,"org_id"?: string,"snapshot"?: NonNullable<Json>,"token"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "report_shares_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: false
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "report_shares_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"saved_views": {
                  Row: {
                    "created_at": string,"created_by": string | null,"dataset_id": string,"filters": NonNullable<Json>,"id": string,"name": string,"org_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string | null,"dataset_id": string,"filters": NonNullable<Json>,"id"?: string,"name": string,"org_id": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string | null,"dataset_id"?: string,"filters"?: NonNullable<Json>,"id"?: string,"name"?: string,"org_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "saved_views_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: false
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "saved_views_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                },"widget_comments": {
                  Row: {
                    "body": string,"created_at": string,"dataset_id": string,"id": string,"org_id": string,"user_id": string,"widget_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"dataset_id": string,"id"?: string,"org_id": string,"user_id"?: string,"widget_id": string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"dataset_id"?: string,"id"?: string,"org_id"?: string,"user_id"?: string,"widget_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "widget_comments_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: false
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_comments_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widget_comments_widget_id_fkey"
      columns: ["widget_id"]
isOneToOne: false
      referencedRelation: "widgets"
      referencedColumns: ["id"]
    }
                  ]
                },"widgets": {
                  Row: {
                    "config": NonNullable<Json>,"created_at": string,"dashboard_id": string,"dataset_id": string | null,"id": string,"org_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "config"?: NonNullable<Json>,"created_at"?: string,"dashboard_id": string,"dataset_id"?: string | null,"id"?: string,"org_id": string
                  }
                  Update: {
                    "config"?: NonNullable<Json>,"created_at"?: string,"dashboard_id"?: string,"dataset_id"?: string | null,"id"?: string,"org_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "widgets_dashboard_id_fkey"
      columns: ["dashboard_id"]
isOneToOne: false
      referencedRelation: "dashboards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widgets_dataset_id_fkey"
      columns: ["dataset_id"]
isOneToOne: false
      referencedRelation: "datasets"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "widgets_org_id_fkey"
      columns: ["org_id"]
isOneToOne: false
      referencedRelation: "organizations"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_invite":
{ Args: { "p_token": string }; Returns: string
                           },
"ai_answers_today":
{ Args: { "p_org_id": string }; Returns: number
                           },
"get_invite":
{ Args: { "p_token": string }; Returns: Json
                           },
"my_invites":
{ Args: Record<PropertyKey, never>; Returns: { "token": string; "org_name": string; "role": Database["public"]["Enums"]["member_role"]; "invited_by": string | null; "expires_at": string }[]
                           },
"take_rate_limit":
{ Args: { "p_bucket": string,"p_limit": number,"p_window_seconds": number }; Returns: boolean
                           },
"use_ai_answer":
{ Args: { "p_org_id": string,"p_limit": number }; Returns: boolean
                           },
"plan_limit":
{ Args: { "p_plan": string,"p_what": string }; Returns: number
                           },
"workspace_stats":
{ Args: { "p_org_id": string }; Returns: Json
                           },
"can_edit_org":
{ Args: { "p_org_id": string }; Returns: boolean
                           },
"create_organization":
{ Args: { "p_name": string }; Returns: string
                           },
"get_shared_report":
{ Args: { "p_token": string }; Returns: Json
                           },
"has_org_role":
{ Args: { "p_org_id": string,"p_roles": (Database["public"]['Enums']["member_role"])[] }; Returns: boolean
                           },
"is_org_member":
{ Args: { "p_org_id": string }; Returns: boolean
                           },
"owns_chat":
{ Args: { "p_chat_id": string,"p_org_id": string }; Returns: boolean
                           },
"same_org_dashboard":
{ Args: { "p_dashboard_id": string,"p_org_id": string }; Returns: boolean
                           },
"same_org_dataset":
{ Args: { "p_dataset_id": string,"p_org_id": string }; Returns: boolean
                           },
"storage_org_id":
{ Args: { "p_name": string }; Returns: string
                           }
          }
          Enums: {
            "dataset_status": "ready"|"error","member_role": "owner"|"admin"|"member"|"viewer"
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
            "dataset_status": ["ready", "error"],"member_role": ["owner", "admin", "member", "viewer"]
          }
        }
} as const
