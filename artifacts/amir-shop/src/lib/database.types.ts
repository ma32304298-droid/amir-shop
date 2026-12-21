export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_bootstrap_tokens: {
        Row: {
          created_at: string
          token_hash: string
          used: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          token_hash: string
          used?: boolean
        }
        Update: {
          created_at?: string
          token_hash?: string
          used?: boolean
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          currency: string
          dollar_rate: number
          id: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          currency?: string
          dollar_rate?: number
          id?: never
          updated_at?: string | null
        }
        Update: {
          currency?: string
          dollar_rate?: number
          id?: never
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: string | null
          id: number
          target_id: string | null
          target_table: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: string | null
          id?: never
          target_id?: string | null
          target_table?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: string | null
          id?: never
          target_id?: string | null
          target_table?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      catalog_products: {
        Row: {
          active: boolean
          brand: string | null
          category: string
          created_at: string
          customer_input_label: string | null
          customer_input_type: string
          description: string | null
          fulfillment_method: string
          id: number
          image_url: string | null
          name: string
          platform: string | null
          price_mru: number
          region: string | null
          slug: string
          source_price_usd: number
          source_url: string
          source_verified_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string | null
          category: string
          created_at?: string
          customer_input_label?: string | null
          customer_input_type?: string
          description?: string | null
          fulfillment_method: string
          id?: number
          image_url?: string | null
          name: string
          platform?: string | null
          region?: string | null
          slug: string
          source_price_usd: number
          source_url: string
          source_verified_at?: string | null
          updated_at?: string
        }
        Update: {
          active?: boolean
          brand?: string | null
          category?: string
          created_at?: string
          customer_input_label?: string | null
          customer_input_type?: string
          description?: string | null
          fulfillment_method?: string
          id?: number
          image_url?: string | null
          name?: string
          platform?: string | null
          region?: string | null
          slug?: string
          source_price_usd?: number
          source_url?: string
          source_verified_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      coupons: {
        Row: {
          code: string
          created_at: string
          discount_type: string
          discount_value: number
          expires_at: string | null
          id: number
          is_active: boolean
          max_uses: number | null
          used_count: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: never
          is_active?: boolean
          max_uses?: number | null
          used_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          discount_type?: string
          discount_value?: number
          expires_at?: string | null
          id?: never
          is_active?: boolean
          max_uses?: number | null
          used_count?: number
        }
        Relationships: []
      }
      games: {
        Row: {
          active: boolean | null
          created_at: string | null
          id: number
          image: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string | null
          id?: number
          image?: string | null
          name: string
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          id?: number
          image?: string | null
          name?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          audience: string
          created_at: string
          event_key: string | null
          id: number
          is_read: boolean
          kind: string
          message: string
          order_id: number | null
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          audience?: string
          created_at?: string
          event_key?: string | null
          id?: never
          is_read?: boolean
          kind?: string
          message: string
          order_id?: number | null
          title: string
          user_id?: string | null
        }
        Update: {
          audience?: string
          created_at?: string
          event_key?: string | null
          id?: never
          is_read?: boolean
          kind?: string
          message?: string
          order_id?: number | null
          title?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          change_source: string
          changed_by: string | null
          created_at: string
          id: number
          new_status: string
          old_status: string | null
          order_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          change_source?: string
          changed_by?: string | null
          created_at?: string
          id?: never
          new_status: string
          old_status?: string | null
          order_id: number
          user_id: string
        }
        Update: {
          change_source?: string
          changed_by?: string | null
          created_at?: string
          id?: never
          new_status?: string
          old_status?: string | null
          order_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_accounts: {
        Row: { id: number; user_id: string; balance_mru: number; status: string; created_at: string; updated_at: string }
        Insert: { id?: number; user_id: string; balance_mru?: number; status?: string; created_at?: string; updated_at?: string }
        Update: { id?: number; user_id?: string; balance_mru?: number; status?: string; created_at?: string; updated_at?: string }
        Relationships: []
      }
      wallet_transactions: {
        Row: { id: number; user_id: string; kind: string; direction: string; amount_mru: number; balance_after_mru: number; reference: string; description: string; created_by: string | null; created_at: string }
        Insert: { id?: number; user_id: string; kind: string; direction: string; amount_mru: number; balance_after_mru: number; reference: string; description: string; created_by?: string | null; created_at?: string }
        Update: { id?: number; user_id?: string; kind?: string; direction?: string; amount_mru?: number; balance_after_mru?: number; reference?: string; description?: string; created_by?: string | null; created_at?: string }
        Relationships: []
      }
      wallet_deposit_requests: {
        Row: { id: number; user_id: string; amount_mru: number; payment_method_id: number; payment_account_id: number; proof_path: string; reference_id: string | null; status: string; admin_note: string | null; wallet_transaction_id: number | null; created_at: string; reviewed_at: string | null; reviewed_by: string | null }
        Insert: { id?: number; user_id: string; amount_mru: number; payment_method_id: number; payment_account_id: number; proof_path: string; reference_id?: string | null; status?: string; admin_note?: string | null; wallet_transaction_id?: number | null; created_at?: string; reviewed_at?: string | null; reviewed_by?: string | null }
        Update: { id?: number; user_id?: string; amount_mru?: number; payment_method_id?: number; payment_account_id?: number; proof_path?: string; reference_id?: string | null; status?: string; admin_note?: string | null; wallet_transaction_id?: number | null; created_at?: string; reviewed_at?: string | null; reviewed_by?: string | null }
        Relationships: [
          { foreignKeyName: "wallet_deposit_requests_payment_method_id_fkey"; columns: ["payment_method_id"]; isOneToOne: false; referencedRelation: "payment_methods"; referencedColumns: ["id"] },
          { foreignKeyName: "wallet_deposit_requests_payment_account_id_fkey"; columns: ["payment_account_id"]; isOneToOne: false; referencedRelation: "payment_accounts"; referencedColumns: ["id"] },
          { foreignKeyName: "wallet_deposit_requests_wallet_transaction_id_fkey"; columns: ["wallet_transaction_id"]; isOneToOne: true; referencedRelation: "wallet_transactions"; referencedColumns: ["id"] }
        ]
      }
      orders: {
        Row: {
          catalog_product_id: number | null
          created_at: string
          currency: string
          customer_identifier: string | null
          fulfillment_method_snapshot: string | null
          game_id: number | null
          id: number
          notes: string | null
          package_id: number | null
          product_brand_snapshot: string | null
          product_category_snapshot: string | null
          product_name_snapshot: string | null
          product_platform_snapshot: string | null
          product_region_snapshot: string | null
          product_source_price_usd_snapshot: number | null
          quantity: number
          status: string
          total_amount: number
          updated_at: string
          user_id: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          catalog_product_id?: number | null
          created_at?: string
          currency?: string
          customer_identifier?: string | null
          fulfillment_method_snapshot?: string | null
          game_id?: number | null
          id?: number
          notes?: string | null
          package_id?: number | null
          product_brand_snapshot?: string | null
          product_category_snapshot?: string | null
          product_name_snapshot?: string | null
          product_platform_snapshot?: string | null
          product_region_snapshot?: string | null
          product_source_price_usd_snapshot?: number | null
          quantity?: number
          status?: string
          total_amount?: number
          updated_at?: string
          user_id: string
          whatsapp?: string | null
        }
        Update: {
          catalog_product_id?: number | null
          created_at?: string
          currency?: string
          customer_identifier?: string | null
          fulfillment_method_snapshot?: string | null
          game_id?: number | null
          id?: number
          notes?: string | null
          package_id?: number | null
          product_brand_snapshot?: string | null
          product_category_snapshot?: string | null
          product_name_snapshot?: string | null
          product_platform_snapshot?: string | null
          product_region_snapshot?: string | null
          product_source_price_usd_snapshot?: number | null
          quantity?: number
          status?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_catalog_product_id_fkey"
            columns: ["catalog_product_id"]
            isOneToOne: false
            referencedRelation: "catalog_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      packages: {
        Row: {
          active: boolean | null
          amount: string
          created_at: string | null
          currency: string | null
          custom_price: number | null
          description: string | null
          game_id: number | null
          id: number
          name: string
          price: number | null
          price_usd: number | null
          product_type: string | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          amount: string
          created_at?: string | null
          currency?: string | null
          custom_price?: number | null
          description?: string | null
          game_id?: number | null
          id?: number
          name: string
          price?: number | null
          price_usd?: number | null
          product_type?: string | null
          sort_order?: number | null
        }
        Update: {
          active?: boolean | null
          amount?: string
          created_at?: string | null
          currency?: string | null
          custom_price?: number | null
          description?: string | null
          game_id?: number | null
          id?: number
          name?: string
          price?: number | null
          price_usd?: number | null
          product_type?: string | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "games"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_accounts: {
        Row: {
          account_name: string
          account_number: string | null
          created_at: string | null
          id: number
          is_active: boolean | null
          payment_method_id: number | null
          qr_image: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number?: string | null
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          payment_method_id?: number | null
          qr_image?: string | null
          updated_at?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string | null
          created_at?: string | null
          id?: number
          is_active?: boolean | null
          payment_method_id?: number | null
          qr_image?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_accounts_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_methods: {
        Row: {
          account_info: string | null
          active: boolean
          code: string
          created_at: string
          id: number
          name: string
        }
        ComputedFields: never
        Insert: {
          account_info?: string | null
          active?: boolean
          code: string
          created_at?: string
          id?: number
          name: string
        }
        Update: {
          account_info?: string | null
          active?: boolean
          code?: string
          created_at?: string
          id?: number
          name?: string
        }
        Relationships: []
      }
      payment_proofs: {
        Row: {
          admin_note: string | null
          amount: number
          created_at: string
          id: number
          order_id: number
          payment_method_id: number
          proof_url: string | null
          reference_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          amount: number
          created_at?: string
          id?: number
          order_id: number
          payment_method_id: number
          proof_url?: string | null
          reference_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          admin_note?: string | null
          amount?: number
          created_at?: string
          id?: number
          order_id?: number
          payment_method_id?: number
          proof_url?: string | null
          reference_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_proofs_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_proofs_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      digital_inventory_keys: {
        Row: {
          id: number
          catalog_product_id: number
          key_value: string
          key_fingerprint: string
          status: string
          order_id: number | null
          created_by: string | null
          created_at: string
          updated_at: string
          sold_at: string | null
        }
        Insert: {
          id?: number
          catalog_product_id: number
          key_value: string
          key_fingerprint: string
          status?: string
          order_id?: number | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
          sold_at?: string | null
        }
        Update: {
          id?: number
          catalog_product_id?: number
          key_value?: string
          key_fingerprint?: string
          status?: string
          order_id?: number | null
          created_by?: string | null
          created_at?: string
          updated_at?: string
          sold_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "digital_inventory_keys_catalog_product_id_fkey"
            columns: ["catalog_product_id"]
            isOneToOne: false
            referencedRelation: "catalog_products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "digital_inventory_keys_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_deliveries: {
        Row: {
          created_at: string
          customer_message: string | null
          delivered_at: string | null
          delivered_by: string | null
          delivery_payload: string | null
          id: number
          order_id: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_message?: string | null
          delivered_at?: string | null
          delivered_by?: string | null
          delivery_payload?: string | null
          id?: number
          order_id: number
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_message?: string | null
          delivered_at?: string | null
          delivered_by?: string | null
          delivery_payload?: string | null
          id?: number
          order_id?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_deliveries_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          ban_reason: string | null
          created_at: string | null
          display_name: string | null
          is_admin: boolean | null
          is_banned: boolean | null
          notify_order_updates: boolean
          phone: string | null
          preferred_language: string
          role: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ban_reason?: string | null
          created_at?: string | null
          display_name?: string | null
          is_admin?: boolean | null
          is_banned?: boolean | null
          notify_order_updates?: boolean
          phone?: string | null
          preferred_language?: string
          role?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          ban_reason?: string | null
          created_at?: string | null
          display_name?: string | null
          is_admin?: boolean | null
          is_banned?: boolean | null
          notify_order_updates?: boolean
          phone?: string | null
          preferred_language?: string
          role?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          id: number
          updated_at: string | null
          usd_rate: number
        }
        ComputedFields: never
        Insert: {
          id?: never
          updated_at?: string | null
          usd_rate?: number
        }
        Update: {
          id?: never
          updated_at?: string | null
          usd_rate?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      submit_wallet_deposit_request: { Args: { p_amount_mru: number; p_payment_method_id: number; p_payment_account_id: number; p_proof_path: string; p_reference_id?: string | null }; Returns: Json }
      admin_review_wallet_deposit: { Args: { p_request_id: number; p_decision: string; p_admin_note?: string | null }; Returns: Json }
      admin_adjust_wallet: { Args: { p_user_id: string; p_amount_mru: number; p_direction: string; p_reason: string }; Returns: Json }

      admin_list_catalog_price_drafts: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_review_catalog_price_draft: { Args: { p_draft_id: number; p_region_review: string; p_platform_review: string; p_supplier_review: string; p_fulfillment_review: string; p_source_url: string | null; p_source_verified_at: string | null; p_verified_region: string | null; p_verified_platform: string | null; p_supplier_name: string | null; p_region_evidence_url: string | null; p_platform_evidence_url: string | null; p_supplier_evidence_url: string | null; p_fulfillment_evidence_url: string | null; p_fulfillment_method: string; p_customer_input_type: string; p_customer_input_label: string | null; p_review_notes: string | null }; Returns: boolean }
      admin_promote_catalog_price_draft: { Args: { p_draft_id: number; p_slug: string; p_image_url?: string | null; p_description?: string | null }; Returns: number }
      bootstrap_first_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      calculate_package_price: { Args: { package_id: number }; Returns: number }
      mark_notification_read: { Args: { p_notification_id: number }; Returns: boolean }
      admin_fulfill_digital_code_order: { Args: { p_order_id: number }; Returns: Json }
      admin_set_user_ban: { Args: { target_user_id: string; banned: boolean; reason?: string | null }; Returns: undefined }
      admin_log_action: { Args: { action_name: string; target_table_name?: string | null; target_id_value?: string | null; details_text?: string | null }; Returns: undefined }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
