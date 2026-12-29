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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      _backup_inventory_movements_20261031: {
        Row: {
          balance_after: number | null
          batch_id: string | null
          consignment_order_id: string | null
          consignment_order_item_id: string | null
          cost_match_status: string | null
          created_at: string | null
          created_by: string | null
          id: string | null
          inventory_owner: string | null
          matched_batch_id: string | null
          note: string | null
          order_item_id: string | null
          original_cost_status: string | null
          product_id: string | null
          purchase_order_id: string | null
          quantity_change: number | null
          reference_code: string | null
          repair_order_id: string | null
          sales_note_id: string | null
          source_type: string | null
          unit_cost: number | null
          variant_id: string | null
          warehouse_id: string | null
        }
        ComputedFields: never
        Insert: {
          balance_after?: number | null
          batch_id?: string | null
          consignment_order_id?: string | null
          consignment_order_item_id?: string | null
          cost_match_status?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          inventory_owner?: string | null
          matched_batch_id?: string | null
          note?: string | null
          order_item_id?: string | null
          original_cost_status?: string | null
          product_id?: string | null
          purchase_order_id?: string | null
          quantity_change?: number | null
          reference_code?: string | null
          repair_order_id?: string | null
          sales_note_id?: string | null
          source_type?: string | null
          unit_cost?: number | null
          variant_id?: string | null
          warehouse_id?: string | null
        }
        Update: {
          balance_after?: number | null
          batch_id?: string | null
          consignment_order_id?: string | null
          consignment_order_item_id?: string | null
          cost_match_status?: string | null
          created_at?: string | null
          created_by?: string | null
          id?: string | null
          inventory_owner?: string | null
          matched_batch_id?: string | null
          note?: string | null
          order_item_id?: string | null
          original_cost_status?: string | null
          product_id?: string | null
          purchase_order_id?: string | null
          quantity_change?: number | null
          reference_code?: string | null
          repair_order_id?: string | null
          sales_note_id?: string | null
          source_type?: string | null
          unit_cost?: number | null
          variant_id?: string | null
          warehouse_id?: string | null
        }
        Relationships: []
      }
      _backup_product_inventory_20261031: {
        Row: {
          available_quantity: number | null
          id: string | null
          product_id: string | null
          quantity: number | null
          suspense_quantity: number | null
          updated_at: string | null
          variant_id: string | null
          warehouse_id: string | null
        }
        ComputedFields: never
        Insert: {
          available_quantity?: number | null
          id?: string | null
          product_id?: string | null
          quantity?: number | null
          suspense_quantity?: number | null
          updated_at?: string | null
          variant_id?: string | null
          warehouse_id?: string | null
        }
        Update: {
          available_quantity?: number | null
          id?: string | null
          product_id?: string | null
          quantity?: number | null
          suspense_quantity?: number | null
          updated_at?: string | null
          variant_id?: string | null
          warehouse_id?: string | null
        }
        Relationships: []
      }
      accounting_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          type: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          type?: string
        }
        Relationships: []
      }
      accounting_entries: {
        Row: {
          account_id: string | null
          amount: number
          category_id: string | null
          counterparty_name: string | null
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          exchange_rate: number | null
          id: string
          original_amount: number | null
          original_currency: string | null
          paid_amount: number
          payment_status: Database["public"]["Enums"]["payment_status"]
          reference_id: string | null
          reference_type: string | null
          transaction_date: string
          transfer_to_account_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount: number
          category_id?: string | null
          counterparty_name?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          due_date?: string | null
          exchange_rate?: number | null
          id?: string
          original_amount?: number | null
          original_currency?: string | null
          paid_amount?: number
          payment_status?: Database["public"]["Enums"]["payment_status"]
          reference_id?: string | null
          reference_type?: string | null
          transaction_date?: string
          transfer_to_account_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          category_id?: string | null
          counterparty_name?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string | null
          exchange_rate?: number | null
          id?: string
          original_amount?: number | null
          original_currency?: string | null
          paid_amount?: number
          payment_status?: Database["public"]["Enums"]["payment_status"]
          reference_id?: string | null
          reference_type?: string | null
          transaction_date?: string
          transfer_to_account_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_entries_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounting_entries_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "accounting_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "accounting_entries_transfer_to_account_id_fkey"
            columns: ["transfer_to_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounting_entry_references: {
        Row: {
          amount_applied: number
          created_at: string
          entry_id: string
          id: string
          item_name: string | null
          note: string | null
          reference_id: string | null
          reference_type: string
        }
        ComputedFields: never
        Insert: {
          amount_applied?: number
          created_at?: string
          entry_id: string
          id?: string
          item_name?: string | null
          note?: string | null
          reference_id?: string | null
          reference_type: string
        }
        Update: {
          amount_applied?: number
          created_at?: string
          entry_id?: string
          id?: string
          item_name?: string | null
          note?: string | null
          reference_id?: string | null
          reference_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_entry_references_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "accounting_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          balance: number
          created_at: string
          currency: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          type?: string
          updated_at?: string
        }
        Update: {
          balance?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      agent_corrections: {
        Row: {
          agent_id: string
          agent_preview: NonNullable<Json>
          corrected_by: string | null
          correction_type: string
          created_at: string
          diff: NonNullable<Json>
          evolution_batch_id: string | null
          evolved: boolean
          evolved_at: string | null
          human_final: NonNullable<Json>
          id: string
          skill_version: string | null
          user_input: string
        }
        ComputedFields: never
        Insert: {
          agent_id?: string
          agent_preview: NonNullable<Json>
          corrected_by?: string | null
          correction_type?: string
          created_at?: string
          diff?: NonNullable<Json>
          evolution_batch_id?: string | null
          evolved?: boolean
          evolved_at?: string | null
          human_final: NonNullable<Json>
          id?: string
          skill_version?: string | null
          user_input: string
        }
        Update: {
          agent_id?: string
          agent_preview?: NonNullable<Json>
          corrected_by?: string | null
          correction_type?: string
          created_at?: string
          diff?: NonNullable<Json>
          evolution_batch_id?: string | null
          evolved?: boolean
          evolved_at?: string | null
          human_final?: NonNullable<Json>
          id?: string
          skill_version?: string | null
          user_input?: string
        }
        Relationships: []
      }
      app_secrets: {
        Row: {
          created_at: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          new_value: Json | null
          old_value: Json | null
          performed_by: string
          performed_by_store_role:
            | Database["public"]["Enums"]["store_role"]
            | null
          performed_by_system_role:
            | Database["public"]["Enums"]["system_role"]
            | null
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_by: string
          performed_by_store_role?:
            | Database["public"]["Enums"]["store_role"]
            | null
          performed_by_system_role?:
            | Database["public"]["Enums"]["system_role"]
            | null
          store_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          performed_by?: string
          performed_by_store_role?:
            | Database["public"]["Enums"]["store_role"]
            | null
          performed_by_system_role?:
            | Database["public"]["Enums"]["system_role"]
            | null
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      brand_series: {
        Row: {
          brand_id: string
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          slug: string | null
          sort_order: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          slug?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          brand_id?: string
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          slug?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "brand_series_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          abbreviation: string | null
          created_at: string | null
          description: string | null
          id: string
          name: string
          sort_order: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          abbreviation?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          abbreviation?: string | null
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string | null
          id: string
          is_hidden: boolean
          is_repair_part: boolean
          name: string
          slug: string | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          is_hidden?: boolean
          is_repair_part?: boolean
          name: string
          slug?: string | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_hidden?: boolean
          is_repair_part?: boolean
          name?: string
          slug?: string | null
          sort_order?: number | null
        }
        Relationships: []
      }
      category_hierarchy: {
        Row: {
          child_id: string
          parent_id: string
        }
        ComputedFields: never
        Insert: {
          child_id: string
          parent_id: string
        }
        Update: {
          child_id?: string
          parent_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_hierarchy_child_id_fkey"
            columns: ["child_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_hierarchy_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_spec_links: {
        Row: {
          category_id: string
          is_manual: boolean | null
          required: boolean
          sort_order: number | null
          spec_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          is_manual?: boolean | null
          required?: boolean
          sort_order?: number | null
          spec_id: string
        }
        Update: {
          category_id?: string
          is_manual?: boolean | null
          required?: boolean
          sort_order?: number | null
          spec_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_spec_links_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "category_spec_links_spec_id_fkey"
            columns: ["spec_id"]
            isOneToOne: false
            referencedRelation: "specification_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      consignment_order_items: {
        Row: {
          consignment_order_id: string
          created_at: string
          id: string
          order_item_id: string | null
          product_id: string
          quantity: number
          unit_cost: number
          unit_price: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          consignment_order_id: string
          created_at?: string
          id?: string
          order_item_id?: string | null
          product_id: string
          quantity: number
          unit_cost?: number
          unit_price?: number
          variant_id?: string | null
        }
        Update: {
          consignment_order_id?: string
          created_at?: string
          id?: string
          order_item_id?: string | null
          product_id?: string
          quantity?: number
          unit_cost?: number
          unit_price?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consignment_order_items_consignment_order_id_fkey"
            columns: ["consignment_order_id"]
            isOneToOne: false
            referencedRelation: "consignment_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_order_items_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "consignment_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      consignment_orders: {
        Row: {
          access_token: string
          code: string
          created_at: string
          created_by: string | null
          delivery_method_code: string | null
          delivery_method_id: string | null
          delivery_method_title: string | null
          delivery_type: string | null
          direction: string
          id: string
          note: string | null
          received_at: string | null
          received_by: string | null
          shipped_at: string | null
          shipping_address: Json | null
          shipping_cost: number
          shipping_fee: number
          source_order_id: string | null
          status: string
          store_id: string | null
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          code: string
          created_at?: string
          created_by?: string | null
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          delivery_type?: string | null
          direction: string
          id?: string
          note?: string | null
          received_at?: string | null
          received_by?: string | null
          shipped_at?: string | null
          shipping_address?: Json | null
          shipping_cost?: number
          shipping_fee?: number
          source_order_id?: string | null
          status?: string
          store_id?: string | null
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          code?: string
          created_at?: string
          created_by?: string | null
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          delivery_type?: string | null
          direction?: string
          id?: string
          note?: string | null
          received_at?: string | null
          received_by?: string | null
          shipped_at?: string | null
          shipping_address?: Json | null
          shipping_cost?: number
          shipping_fee?: number
          source_order_id?: string | null
          status?: string
          store_id?: string | null
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consignment_orders_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_orders_delivery_method_id_fkey"
            columns: ["delivery_method_id"]
            isOneToOne: false
            referencedRelation: "delivery_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_orders_source_order_id_fkey"
            columns: ["source_order_id"]
            isOneToOne: false
            referencedRelation: "order_shipment_status"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "consignment_orders_source_order_id_fkey"
            columns: ["source_order_id"]
            isOneToOne: false
            referencedRelation: "order_totals"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "consignment_orders_source_order_id_fkey"
            columns: ["source_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_orders_source_order_id_fkey"
            columns: ["source_order_id"]
            isOneToOne: false
            referencedRelation: "rep_commission_summary"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "consignment_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      consignment_return_items: {
        Row: {
          consignment_order_item_id: string
          created_at: string
          id: string
          quantity: number
          return_id: string
        }
        ComputedFields: never
        Insert: {
          consignment_order_item_id: string
          created_at?: string
          id?: string
          quantity: number
          return_id: string
        }
        Update: {
          consignment_order_item_id?: string
          created_at?: string
          id?: string
          quantity?: number
          return_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "consignment_return_items_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_item_summary"
            referencedColumns: ["consignment_order_item_id"]
          },
          {
            foreignKeyName: "consignment_return_items_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_return_items_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "consignment_returns"
            referencedColumns: ["id"]
          },
        ]
      }
      consignment_returns: {
        Row: {
          consignment_order_id: string
          created_at: string
          created_by: string | null
          direction: string
          id: string
          note: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          consignment_order_id: string
          created_at?: string
          created_by?: string | null
          direction: string
          id?: string
          note?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          consignment_order_id?: string
          created_at?: string
          created_by?: string | null
          direction?: string
          id?: string
          note?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consignment_returns_consignment_order_id_fkey"
            columns: ["consignment_order_id"]
            isOneToOne: false
            referencedRelation: "consignment_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_returns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consignment_sales: {
        Row: {
          consignment_order_id: string
          consignment_order_item_id: string
          created_at: string
          created_by: string | null
          direction: string
          id: string
          order_item_id: string | null
          quantity: number
          report_id: string | null
          reversed: boolean
          sales_note_id: string | null
          source_type: string
          unit_cost: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          consignment_order_id: string
          consignment_order_item_id: string
          created_at?: string
          created_by?: string | null
          direction: string
          id?: string
          order_item_id?: string | null
          quantity: number
          report_id?: string | null
          reversed?: boolean
          sales_note_id?: string | null
          source_type: string
          unit_cost?: number
          unit_price?: number
        }
        Update: {
          consignment_order_id?: string
          consignment_order_item_id?: string
          created_at?: string
          created_by?: string | null
          direction?: string
          id?: string
          order_item_id?: string | null
          quantity?: number
          report_id?: string | null
          reversed?: boolean
          sales_note_id?: string | null
          source_type?: string
          unit_cost?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "consignment_sales_consignment_order_id_fkey"
            columns: ["consignment_order_id"]
            isOneToOne: false
            referencedRelation: "consignment_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_item_summary"
            referencedColumns: ["consignment_order_item_id"]
          },
          {
            foreignKeyName: "consignment_sales_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "consignment_sales_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_note_detail"
            referencedColumns: ["sales_note_id"]
          },
          {
            foreignKeyName: "consignment_sales_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      consignment_sales_reports: {
        Row: {
          confirmed_at: string | null
          confirmed_by: string | null
          consignment_order_id: string
          consignment_order_item_id: string
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          quantity: number
          sale_price: number | null
          status: string
          store_id: string | null
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          consignment_order_id: string
          consignment_order_item_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          quantity: number
          sale_price?: number | null
          status?: string
          store_id?: string | null
        }
        Update: {
          confirmed_at?: string | null
          confirmed_by?: string | null
          consignment_order_id?: string
          consignment_order_item_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          quantity?: number
          sale_price?: number | null
          status?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consignment_sales_reports_confirmed_by_fkey"
            columns: ["confirmed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_reports_consignment_order_id_fkey"
            columns: ["consignment_order_id"]
            isOneToOne: false
            referencedRelation: "consignment_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_reports_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_item_summary"
            referencedColumns: ["consignment_order_item_id"]
          },
          {
            foreignKeyName: "consignment_sales_reports_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_reports_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_sales_reports_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      consignment_settlements: {
        Row: {
          account_id: string | null
          amount: number
          consignment_order_id: string
          created_at: string
          id: string
          note: string | null
          settled_at: string | null
          settled_by: string | null
          settlement_type: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          amount?: number
          consignment_order_id: string
          created_at?: string
          id?: string
          note?: string | null
          settled_at?: string | null
          settled_by?: string | null
          settlement_type: string
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          amount?: number
          consignment_order_id?: string
          created_at?: string
          id?: string
          note?: string | null
          settled_at?: string | null
          settled_by?: string | null
          settlement_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consignment_settlements_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_settlements_consignment_order_id_fkey"
            columns: ["consignment_order_id"]
            isOneToOne: false
            referencedRelation: "consignment_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_settlements_settled_by_fkey"
            columns: ["settled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      consolidation_freight_costs: {
        Row: {
          accounting_entry_id: string | null
          amount: number
          amount_twd: number | null
          consolidation_shipment_id: string
          created_at: string
          created_by: string | null
          currency_movement_id: string | null
          freight_type: string
          id: string
          note: string | null
          paid_date: string | null
          payment_account_id: string | null
          payment_status: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accounting_entry_id?: string | null
          amount: number
          amount_twd?: number | null
          consolidation_shipment_id: string
          created_at?: string
          created_by?: string | null
          currency_movement_id?: string | null
          freight_type: string
          id?: string
          note?: string | null
          paid_date?: string | null
          payment_account_id?: string | null
          payment_status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          accounting_entry_id?: string | null
          amount?: number
          amount_twd?: number | null
          consolidation_shipment_id?: string
          created_at?: string
          created_by?: string | null
          currency_movement_id?: string | null
          freight_type?: string
          id?: string
          note?: string | null
          paid_date?: string | null
          payment_account_id?: string | null
          payment_status?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "consolidation_freight_costs_accounting_entry_id_fkey"
            columns: ["accounting_entry_id"]
            isOneToOne: false
            referencedRelation: "accounting_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_freight_costs_consolidation_shipment_id_fkey"
            columns: ["consolidation_shipment_id"]
            isOneToOne: false
            referencedRelation: "consolidation_shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_freight_costs_currency_movement_id_fkey"
            columns: ["currency_movement_id"]
            isOneToOne: false
            referencedRelation: "currency_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_freight_costs_payment_account_id_fkey"
            columns: ["payment_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_freight_costs_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      consolidation_shipment_pos: {
        Row: {
          allocated_freight: number
          consolidation_shipment_id: string
          consolidation_weight: number | null
          created_at: string
          id: string
          purchase_order_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          allocated_freight?: number
          consolidation_shipment_id: string
          consolidation_weight?: number | null
          created_at?: string
          id?: string
          purchase_order_id: string
          status?: string
        }
        Update: {
          allocated_freight?: number
          consolidation_shipment_id?: string
          consolidation_weight?: number | null
          created_at?: string
          id?: string
          purchase_order_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "consolidation_shipment_pos_consolidation_shipment_id_fkey"
            columns: ["consolidation_shipment_id"]
            isOneToOne: false
            referencedRelation: "consolidation_shipments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consolidation_shipment_pos_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: true
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "consolidation_shipment_pos_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: true
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      consolidation_shipments: {
        Row: {
          code: string
          consolidation_total_weight: number | null
          created_at: string
          created_by: string | null
          customs_clearance_number: string | null
          date: string
          freight_allocation_stale: boolean
          freight_amount: number | null
          freight_currency: string
          id: string
          landed_total_amount: number | null
          name: string
          note: string | null
          shipping_type: string
          status: string
          updated_at: string
          warehouse_name: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          consolidation_total_weight?: number | null
          created_at?: string
          created_by?: string | null
          customs_clearance_number?: string | null
          date?: string
          freight_allocation_stale?: boolean
          freight_amount?: number | null
          freight_currency?: string
          id?: string
          landed_total_amount?: number | null
          name: string
          note?: string | null
          shipping_type?: string
          status?: string
          updated_at?: string
          warehouse_name?: string | null
        }
        Update: {
          code?: string
          consolidation_total_weight?: number | null
          created_at?: string
          created_by?: string | null
          customs_clearance_number?: string | null
          date?: string
          freight_allocation_stale?: boolean
          freight_amount?: number | null
          freight_currency?: string
          id?: string
          landed_total_amount?: number | null
          name?: string
          note?: string | null
          shipping_type?: string
          status?: string
          updated_at?: string
          warehouse_name?: string | null
        }
        Relationships: []
      }
      countries: {
        Row: {
          code: string
          created_at: string
          default_currency_code: string
          is_active: boolean
          name_en: string | null
          name_zh: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          default_currency_code: string
          is_active?: boolean
          name_en?: string | null
          name_zh: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          default_currency_code?: string
          is_active?: boolean
          name_en?: string | null
          name_zh?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "countries_default_currency_code_fkey"
            columns: ["default_currency_code"]
            isOneToOne: false
            referencedRelation: "currencies"
            referencedColumns: ["code"]
          },
        ]
      }
      currencies: {
        Row: {
          code: string
          created_at: string
          decimals: number
          is_active: boolean
          name_zh: string
          sort_order: number
          symbol: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          decimals?: number
          is_active?: boolean
          name_zh: string
          sort_order?: number
          symbol?: string | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          decimals?: number
          is_active?: boolean
          name_zh?: string
          sort_order?: number
          symbol?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      currency_batch_consumptions: {
        Row: {
          batch_id: string
          consumed_amount: number
          created_at: string
          historical_twd_cost: number
          id: string
          movement_id: string
          receipt_id: string | null
          refund_of_movement_id: string | null
          reversal_of_movement_id: string | null
          status: string
          transfer_fee_amount: number | null
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          consumed_amount: number
          created_at?: string
          historical_twd_cost: number
          id?: string
          movement_id: string
          receipt_id?: string | null
          refund_of_movement_id?: string | null
          reversal_of_movement_id?: string | null
          status?: string
          transfer_fee_amount?: number | null
        }
        Update: {
          batch_id?: string
          consumed_amount?: number
          created_at?: string
          historical_twd_cost?: number
          id?: string
          movement_id?: string
          receipt_id?: string | null
          refund_of_movement_id?: string | null
          reversal_of_movement_id?: string | null
          status?: string
          transfer_fee_amount?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "currency_batch_consumptions_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "currency_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currency_batch_consumptions_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "currency_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currency_batch_consumptions_refund_of_movement_id_fkey"
            columns: ["refund_of_movement_id"]
            isOneToOne: false
            referencedRelation: "currency_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currency_batch_consumptions_reversal_of_movement_id_fkey"
            columns: ["reversal_of_movement_id"]
            isOneToOne: false
            referencedRelation: "currency_movements"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_batch_inventory: {
        Row: {
          account_id: string
          batch_id: string
          remaining_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          batch_id: string
          remaining_amount: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          batch_id?: string
          remaining_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_cbi_batch_account"
            columns: ["batch_id", "account_id"]
            isOneToOne: false
            referencedRelation: "currency_batches"
            referencedColumns: ["id", "account_id"]
          },
        ]
      }
      currency_batches: {
        Row: {
          account_id: string
          amount: number
          created_at: string
          exchange_rate: number
          id: string
          inbound_movement_id: string | null
          source_id: string | null
          source_type: string
          status: string
          transaction_date: string
          transfer_source_batch_id: string | null
          twd_equivalent: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount: number
          created_at?: string
          exchange_rate: number
          id?: string
          inbound_movement_id?: string | null
          source_id?: string | null
          source_type: string
          status?: string
          transaction_date: string
          transfer_source_batch_id?: string | null
          twd_equivalent: number
        }
        Update: {
          account_id?: string
          amount?: number
          created_at?: string
          exchange_rate?: number
          id?: string
          inbound_movement_id?: string | null
          source_id?: string | null
          source_type?: string
          status?: string
          transaction_date?: string
          transfer_source_batch_id?: string | null
          twd_equivalent?: number
        }
        Relationships: [
          {
            foreignKeyName: "currency_batches_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currency_batches_inbound_movement_id_fkey"
            columns: ["inbound_movement_id"]
            isOneToOne: false
            referencedRelation: "currency_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "currency_batches_transfer_source_batch_id_fkey"
            columns: ["transfer_source_batch_id"]
            isOneToOne: false
            referencedRelation: "currency_batches"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_cost_adjustments: {
        Row: {
          created_at: string
          delta_amount: number
          id: string
          movement_id: string
          new_consumptions: NonNullable<Json>
          original_consumptions: NonNullable<Json>
          trigger_reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta_amount: number
          id?: string
          movement_id: string
          new_consumptions: NonNullable<Json>
          original_consumptions: NonNullable<Json>
          trigger_reason: string
        }
        Update: {
          created_at?: string
          delta_amount?: number
          id?: string
          movement_id?: string
          new_consumptions?: NonNullable<Json>
          original_consumptions?: NonNullable<Json>
          trigger_reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "currency_cost_adjustments_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "currency_movements"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_movements: {
        Row: {
          account_id: string
          amount_change: number
          created_at: string
          exchange_rate: number
          id: string
          receipt_id: string | null
          reference_id: string | null
          source_type: string
          transaction_date: string
          twd_equivalent: number
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount_change: number
          created_at?: string
          exchange_rate: number
          id?: string
          receipt_id?: string | null
          reference_id?: string | null
          source_type: string
          transaction_date: string
          twd_equivalent: number
        }
        Update: {
          account_id?: string
          amount_change?: number
          created_at?: string
          exchange_rate?: number
          id?: string
          receipt_id?: string | null
          reference_id?: string | null
          source_type?: string
          transaction_date?: string
          twd_equivalent?: number
        }
        Relationships: [
          {
            foreignKeyName: "currency_movements_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_transaction_results: {
        Row: {
          account_id: string | null
          created_at: string
          group_id: string | null
          is_reversed: boolean
          operation_type: string
          receipt_id: string
          request_hash: string
          result_json: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          created_at?: string
          group_id?: string | null
          is_reversed?: boolean
          operation_type: string
          receipt_id: string
          request_hash: string
          result_json: NonNullable<Json>
        }
        Update: {
          account_id?: string | null
          created_at?: string
          group_id?: string | null
          is_reversed?: boolean
          operation_type?: string
          receipt_id?: string
          request_hash?: string
          result_json?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "currency_transaction_results_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_statement_share_stores: {
        Row: {
          statement_id: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          statement_id: string
          store_id: string
        }
        Update: {
          statement_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_statement_share_stores_statement_id_fkey"
            columns: ["statement_id"]
            isOneToOne: false
            referencedRelation: "customer_statement_shares"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_statement_share_stores_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_statement_shares: {
        Row: {
          access_token: string
          brand: string | null
          created_at: string
          created_by: string
          date_from: string
          date_to: string
          id: string
          store_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          brand?: string | null
          created_at?: string
          created_by: string
          date_from: string
          date_to: string
          id?: string
          store_id?: string | null
          title: string
        }
        Update: {
          access_token?: string
          brand?: string | null
          created_at?: string
          created_by?: string
          date_from?: string
          date_to?: string
          id?: string
          store_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_statement_shares_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      data_change_logs: {
        Row: {
          action: string
          created_at: string | null
          id: number
          record_id: string
          table_name: string
          version_tag: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          id?: number
          record_id: string
          table_name: string
          version_tag?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          id?: number
          record_id?: string
          table_name?: string
          version_tag?: string | null
        }
        Relationships: []
      }
      data_snapshots: {
        Row: {
          data_json: NonNullable<Json>
          last_sequence_id: string
          table_name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          data_json: NonNullable<Json>
          last_sequence_id: string
          table_name: string
          updated_at?: string | null
        }
        Update: {
          data_json?: NonNullable<Json>
          last_sequence_id?: string
          table_name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      data_versions: {
        Row: {
          last_triggered_by: string | null
          table_name: string
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          last_triggered_by?: string | null
          table_name: string
          updated_at?: string
          version?: string
        }
        Update: {
          last_triggered_by?: string | null
          table_name?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      delivery_methods: {
        Row: {
          code: string
          cost: number
          created_at: string
          fee_payment: string
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          price: number
          sort_order: number
          supplier_id: string | null
          tracking_url_template: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          cost?: number
          created_at?: string
          fee_payment?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          price?: number
          sort_order?: number
          supplier_id?: string | null
          tracking_url_template?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          code?: string
          cost?: number
          created_at?: string
          fee_payment?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          price?: number
          sort_order?: number
          supplier_id?: string | null
          tracking_url_template?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_methods_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      device_brands: {
        Row: {
          banner_url: string | null
          created_at: string | null
          id: string
          logo_url: string | null
          name: string
          slug: string | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          name: string
          slug?: string | null
          sort_order?: number | null
        }
        Update: {
          banner_url?: string | null
          created_at?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          slug?: string | null
          sort_order?: number | null
        }
        Relationships: []
      }
      device_model_group_history: {
        Row: {
          action: string
          created_at: string | null
          group_id: string
          id: string
          new_data: Json | null
          old_data: Json | null
          performed_by: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          group_id: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          group_id?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          performed_by?: string | null
        }
        Relationships: []
      }
      device_model_group_items: {
        Row: {
          created_at: string | null
          group_id: string
          id: string
          model_id: string
          position: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          group_id: string
          id?: string
          model_id: string
          position?: number | null
        }
        Update: {
          created_at?: string | null
          group_id?: string
          id?: string
          model_id?: string
          position?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "device_model_group_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "device_model_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_model_group_items_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
        ]
      }
      device_model_groups: {
        Row: {
          created_at: string | null
          deleted_at: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      device_model_spec_options: {
        Row: {
          aspect: string
          created_at: string
          id: string
          is_active: boolean
          model_id: string
          sort_order: number
          value: string
        }
        ComputedFields: never
        Insert: {
          aspect: string
          created_at?: string
          id?: string
          is_active?: boolean
          model_id: string
          sort_order?: number
          value: string
        }
        Update: {
          aspect?: string
          created_at?: string
          id?: string
          is_active?: boolean
          model_id?: string
          sort_order?: number
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_model_spec_options_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
        ]
      }
      device_model_versions: {
        Row: {
          color: string | null
          cpu: string | null
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          model_id: string
          ram: string | null
          sort_order: number
          storage: string | null
          updated_at: string
          version_name: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          cpu?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          model_id: string
          ram?: string | null
          sort_order?: number
          storage?: string | null
          updated_at?: string
          version_name: string
        }
        Update: {
          color?: string | null
          cpu?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          model_id?: string
          ram?: string | null
          sort_order?: number
          storage?: string | null
          updated_at?: string
          version_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_model_versions_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
        ]
      }
      device_models: {
        Row: {
          aliases: string[] | null
          brand_id: string | null
          created_at: string | null
          device_remarks: string | null
          device_series: string | null
          device_type: string | null
          id: string
          is_active: boolean | null
          name: string
          release_date: string | null
          screen_size: string | null
          sort_order: number | null
          specifications: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          aliases?: string[] | null
          brand_id?: string | null
          created_at?: string | null
          device_remarks?: string | null
          device_series?: string | null
          device_type?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          release_date?: string | null
          screen_size?: string | null
          sort_order?: number | null
          specifications?: Json | null
          updated_at?: string | null
        }
        Update: {
          aliases?: string[] | null
          brand_id?: string | null
          created_at?: string | null
          device_remarks?: string | null
          device_series?: string | null
          device_type?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          release_date?: string | null
          screen_size?: string | null
          sort_order?: number | null
          specifications?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "device_models_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "device_brands"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_bindings: {
        Row: {
          binding_type: string
          bound_product_id: string | null
          bound_variant_id: string | null
          created_at: string | null
          id: string
          product_id: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          binding_type: string
          bound_product_id?: string | null
          bound_variant_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          variant_id?: string | null
        }
        Update: {
          binding_type?: string
          bound_product_id?: string | null
          bound_variant_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_bindings_bound_product_id_fkey"
            columns: ["bound_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_bindings_bound_variant_id_fkey"
            columns: ["bound_variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "entity_bindings_bound_variant_id_fkey"
            columns: ["bound_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_bindings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_bindings_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "entity_bindings_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_model_relations: {
        Row: {
          created_at: string | null
          group_id: string | null
          id: string
          model_id: string | null
          product_id: string | null
          reason: string | null
          relation_type: string
          sort_order: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          group_id?: string | null
          id?: string
          model_id?: string | null
          product_id?: string | null
          reason?: string | null
          relation_type: string
          sort_order?: number
          variant_id?: string | null
        }
        Update: {
          created_at?: string | null
          group_id?: string | null
          id?: string
          model_id?: string | null
          product_id?: string | null
          reason?: string | null
          relation_type?: string
          sort_order?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_model_relations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "device_model_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_model_relations_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_model_relations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_model_relations_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "entity_model_relations_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_spec_values: {
        Row: {
          category_id: string
          created_at: string | null
          deleted_at: string | null
          display_order: number | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["spec_entity_type"]
          id: string
          instance_uuid: string
          is_inherited: boolean | null
          lifecycle_state:
            | Database["public"]["Enums"]["spec_instance_state"]
            | null
          origin_entity_id: string | null
          parent_id: string | null
          spec_id: string
          spec_version: number | null
          updated_at: string | null
          value: Json | null
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string | null
          deleted_at?: string | null
          display_order?: number | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["spec_entity_type"]
          id?: string
          instance_uuid?: string
          is_inherited?: boolean | null
          lifecycle_state?:
            | Database["public"]["Enums"]["spec_instance_state"]
            | null
          origin_entity_id?: string | null
          parent_id?: string | null
          spec_id: string
          spec_version?: number | null
          updated_at?: string | null
          value?: Json | null
        }
        Update: {
          category_id?: string
          created_at?: string | null
          deleted_at?: string | null
          display_order?: number | null
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["spec_entity_type"]
          id?: string
          instance_uuid?: string
          is_inherited?: boolean | null
          lifecycle_state?:
            | Database["public"]["Enums"]["spec_instance_state"]
            | null
          origin_entity_id?: string | null
          parent_id?: string | null
          spec_id?: string
          spec_version?: number | null
          updated_at?: string | null
          value?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "product_spec_values_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_spec_values_spec_id_fkey"
            columns: ["spec_id"]
            isOneToOne: false
            referencedRelation: "specification_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      filter_group_items: {
        Row: {
          created_at: string
          display_name: string
          entity_id: string
          entity_type: string
          group_id: string
          id: string
          image_url: string | null
          is_active: boolean | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          entity_id: string
          entity_type: string
          group_id: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string
          display_name?: string
          entity_id?: string
          entity_type?: string
          group_id?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "filter_group_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "filter_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      filter_groups: {
        Row: {
          created_at: string
          filter_type: string
          icon_url: string | null
          id: string
          is_active: boolean | null
          name: string
          slug: string | null
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          filter_type: string
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          slug?: string | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string
          filter_type?: string
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          slug?: string | null
          sort_order?: number | null
        }
        Relationships: []
      }
      inventory_movement_cost_allocations: {
        Row: {
          batch_id: string
          id: string
          matched_at: string
          matched_by: string | null
          matched_quantity: number
          movement_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          id?: string
          matched_at?: string
          matched_by?: string | null
          matched_quantity: number
          movement_id: string
          unit_cost: number
        }
        Update: {
          batch_id?: string
          id?: string
          matched_at?: string
          matched_by?: string | null
          matched_quantity?: number
          movement_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movement_cost_allocations_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "product_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movement_cost_allocations_matched_by_fkey"
            columns: ["matched_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movement_cost_allocations_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "inventory_movements"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movement_po_allocations: {
        Row: {
          id: string
          matched_at: string
          matched_by: string | null
          matched_quantity: number
          movement_id: string
          po_item_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          matched_at?: string
          matched_by?: string | null
          matched_quantity: number
          movement_id: string
          po_item_id: string
          unit_cost: number
        }
        Update: {
          id?: string
          matched_at?: string
          matched_by?: string | null
          matched_quantity?: number
          movement_id?: string
          po_item_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movement_po_allocations_matched_by_fkey"
            columns: ["matched_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movement_po_allocations_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: false
            referencedRelation: "inventory_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movement_po_allocations_po_item_id_fkey"
            columns: ["po_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_item_id"]
          },
          {
            foreignKeyName: "inventory_movement_po_allocations_po_item_id_fkey"
            columns: ["po_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_movements: {
        Row: {
          balance_after: number
          batch_id: string | null
          consignment_order_id: string | null
          consignment_order_item_id: string | null
          cost_match_status: string
          created_at: string | null
          created_by: string | null
          id: string
          inventory_owner: string
          matched_batch_id: string | null
          matched_po_item_id: string | null
          note: string | null
          order_item_id: string | null
          original_cost_status: string | null
          product_id: string
          purchase_order_id: string | null
          quantity_change: number
          reference_code: string | null
          repair_order_id: string | null
          sales_note_id: string | null
          source_type: string
          unit_cost: number | null
          variant_id: string | null
          warehouse_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          batch_id?: string | null
          consignment_order_id?: string | null
          consignment_order_item_id?: string | null
          cost_match_status?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          inventory_owner?: string
          matched_batch_id?: string | null
          matched_po_item_id?: string | null
          note?: string | null
          order_item_id?: string | null
          original_cost_status?: string | null
          product_id: string
          purchase_order_id?: string | null
          quantity_change: number
          reference_code?: string | null
          repair_order_id?: string | null
          sales_note_id?: string | null
          source_type: string
          unit_cost?: number | null
          variant_id?: string | null
          warehouse_id: string
        }
        Update: {
          balance_after?: number
          batch_id?: string | null
          consignment_order_id?: string | null
          consignment_order_item_id?: string | null
          cost_match_status?: string
          created_at?: string | null
          created_by?: string | null
          id?: string
          inventory_owner?: string
          matched_batch_id?: string | null
          matched_po_item_id?: string | null
          note?: string | null
          order_item_id?: string | null
          original_cost_status?: string | null
          product_id?: string
          purchase_order_id?: string | null
          quantity_change?: number
          reference_code?: string | null
          repair_order_id?: string | null
          sales_note_id?: string | null
          source_type?: string
          unit_cost?: number | null
          variant_id?: string | null
          warehouse_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "product_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_consignment_order_id_fkey"
            columns: ["consignment_order_id"]
            isOneToOne: false
            referencedRelation: "consignment_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_item_summary"
            referencedColumns: ["consignment_order_item_id"]
          },
          {
            foreignKeyName: "inventory_movements_consignment_order_item_id_fkey"
            columns: ["consignment_order_item_id"]
            isOneToOne: false
            referencedRelation: "consignment_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_created_by_fkey1"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_matched_batch_id_fkey"
            columns: ["matched_batch_id"]
            isOneToOne: false
            referencedRelation: "product_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_matched_po_item_id_fkey"
            columns: ["matched_po_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_item_id"]
          },
          {
            foreignKeyName: "inventory_movements_matched_po_item_id_fkey"
            columns: ["matched_po_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_product_id_fkey1"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "inventory_movements_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_note_detail"
            referencedColumns: ["sales_note_id"]
          },
          {
            foreignKeyName: "inventory_movements_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_notes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey1"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey1"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          is_pre_created: boolean | null
          role: Database["public"]["Enums"]["store_role"]
          status: Database["public"]["Enums"]["invitation_status"]
          store_id: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          is_pre_created?: boolean | null
          role: Database["public"]["Enums"]["store_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          store_id?: string | null
          token?: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          is_pre_created?: boolean | null
          role?: Database["public"]["Enums"]["store_role"]
          status?: Database["public"]["Enums"]["invitation_status"]
          store_id?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      market_listings: {
        Row: {
          author_id: string
          brand: string | null
          condition: string | null
          contact_method: Database["public"]["Enums"]["market_contact_method"]
          created_at: string
          description: string | null
          id: string
          images: string[] | null
          listing_type: Database["public"]["Enums"]["market_listing_type"]
          main_category: string
          model: string | null
          price: number | null
          published_at: string | null
          status: Database["public"]["Enums"]["market_listing_status"]
          sub_category: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          brand?: string | null
          condition?: string | null
          contact_method?: Database["public"]["Enums"]["market_contact_method"]
          created_at?: string
          description?: string | null
          id?: string
          images?: string[] | null
          listing_type: Database["public"]["Enums"]["market_listing_type"]
          main_category?: string
          model?: string | null
          price?: number | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["market_listing_status"]
          sub_category?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          brand?: string | null
          condition?: string | null
          contact_method?: Database["public"]["Enums"]["market_contact_method"]
          created_at?: string
          description?: string | null
          id?: string
          images?: string[] | null
          listing_type?: Database["public"]["Enums"]["market_listing_type"]
          main_category?: string
          model?: string | null
          price?: number | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["market_listing_status"]
          sub_category?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_market_listings_author_profile"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_bots: {
        Row: {
          bot_token: string | null
          channel: string
          chat_id: string | null
          created_at: string
          event_types: string[]
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bot_token?: string | null
          channel?: string
          chat_id?: string | null
          created_at?: string
          event_types?: string[]
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          bot_token?: string | null
          channel?: string
          chat_id?: string | null
          created_at?: string
          event_types?: string[]
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_outbox: {
        Row: {
          attempts: number
          bot_id: string | null
          chat_id: string | null
          created_at: string
          event_type: string
          id: string
          last_error: string | null
          message_id: number | null
          payload: NonNullable<Json>
          processed_at: string | null
          ref_id: string | null
          ref_type: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          bot_id?: string | null
          chat_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          last_error?: string | null
          message_id?: number | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          ref_id?: string | null
          ref_type?: string | null
          status?: string
        }
        Update: {
          attempts?: number
          bot_id?: string | null
          chat_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          last_error?: string | null
          message_id?: number | null
          payload?: NonNullable<Json>
          processed_at?: string | null
          ref_id?: string | null
          ref_type?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_outbox_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "notification_bots"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          read: boolean
          store_id: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message: string
          read?: boolean
          store_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          read?: boolean
          store_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          cost_match_status: string
          cost_recalculated_at: string | null
          cost_source_batch_id: string | null
          cost_source_po_item_id: string | null
          created_at: string
          id: string
          is_repair: boolean
          line_note: string | null
          line_type: string
          order_id: string
          original_cost_status: string | null
          parent_order_item_id: string | null
          product_id: string
          quantity: number
          return_status: string | null
          selected_model_name: string | null
          shipped_quantity: number
          shipping_payment: string | null
          sort_order: number
          source_order_id: string | null
          source_pool_id: string | null
          status: Database["public"]["Enums"]["order_item_status"]
          store_id: string
          unit_cost: number
          unit_price: number
          updated_at: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost_match_status?: string
          cost_recalculated_at?: string | null
          cost_source_batch_id?: string | null
          cost_source_po_item_id?: string | null
          created_at?: string
          id?: string
          is_repair?: boolean
          line_note?: string | null
          line_type?: string
          order_id: string
          original_cost_status?: string | null
          parent_order_item_id?: string | null
          product_id: string
          quantity?: number
          return_status?: string | null
          selected_model_name?: string | null
          shipped_quantity?: number
          shipping_payment?: string | null
          sort_order?: number
          source_order_id?: string | null
          source_pool_id?: string | null
          status?: Database["public"]["Enums"]["order_item_status"]
          store_id: string
          unit_cost?: number
          unit_price: number
          updated_at?: string
          variant_id?: string | null
        }
        Update: {
          cost_match_status?: string
          cost_recalculated_at?: string | null
          cost_source_batch_id?: string | null
          cost_source_po_item_id?: string | null
          created_at?: string
          id?: string
          is_repair?: boolean
          line_note?: string | null
          line_type?: string
          order_id?: string
          original_cost_status?: string | null
          parent_order_item_id?: string | null
          product_id?: string
          quantity?: number
          return_status?: string | null
          selected_model_name?: string | null
          shipped_quantity?: number
          shipping_payment?: string | null
          sort_order?: number
          source_order_id?: string | null
          source_pool_id?: string | null
          status?: Database["public"]["Enums"]["order_item_status"]
          store_id?: string
          unit_cost?: number
          unit_price?: number
          updated_at?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_order_items_store"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_cost_source_batch_id_fkey"
            columns: ["cost_source_batch_id"]
            isOneToOne: false
            referencedRelation: "product_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_cost_source_po_item_id_fkey"
            columns: ["cost_source_po_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_item_id"]
          },
          {
            foreignKeyName: "order_items_cost_source_po_item_id_fkey"
            columns: ["cost_source_po_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "order_shipment_status"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "order_totals"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "rep_commission_summary"
            referencedColumns: ["order_id"]
          },
          {
            foreignKeyName: "order_items_parent_order_item_id_fkey"
            columns: ["parent_order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          access_token: string | null
          code: string | null
          consignment_mode: boolean
          created_at: string
          created_by: string
          delivery_method_code: string | null
          delivery_method_id: string | null
          delivery_method_title: string | null
          delivery_type: string | null
          id: string
          notes: string | null
          sales_rep_id: string | null
          shipping_address: Json | null
          shipping_cost: number
          shipping_fee: number
          source_type: Database["public"]["Enums"]["order_source_type"]
          status: Database["public"]["Enums"]["order_status"]
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          code?: string | null
          consignment_mode?: boolean
          created_at?: string
          created_by: string
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          delivery_type?: string | null
          id?: string
          notes?: string | null
          sales_rep_id?: string | null
          shipping_address?: Json | null
          shipping_cost?: number
          shipping_fee?: number
          source_type?: Database["public"]["Enums"]["order_source_type"]
          status?: Database["public"]["Enums"]["order_status"]
          store_id: string
          updated_at?: string
        }
        Update: {
          access_token?: string | null
          code?: string | null
          consignment_mode?: boolean
          created_at?: string
          created_by?: string
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          delivery_type?: string | null
          id?: string
          notes?: string | null
          sales_rep_id?: string | null
          shipping_address?: Json | null
          shipping_cost?: number
          shipping_fee?: number
          source_type?: Database["public"]["Enums"]["order_source_type"]
          status?: Database["public"]["Enums"]["order_status"]
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_delivery_method_id_fkey"
            columns: ["delivery_method_id"]
            isOneToOne: false
            referencedRelation: "delivery_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      product_addon_bindings: {
        Row: {
          addon_product_id: string
          addon_variant_id: string | null
          created_at: string
          id: string
          parent_product_id: string
          parent_variant_id: string | null
          quantity: number
          sort_order: number
          trigger_condition: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addon_product_id: string
          addon_variant_id?: string | null
          created_at?: string
          id?: string
          parent_product_id: string
          parent_variant_id?: string | null
          quantity?: number
          sort_order?: number
          trigger_condition?: Json | null
          updated_at?: string
        }
        Update: {
          addon_product_id?: string
          addon_variant_id?: string | null
          created_at?: string
          id?: string
          parent_product_id?: string
          parent_variant_id?: string | null
          quantity?: number
          sort_order?: number
          trigger_condition?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_addon_bindings_addon_product_id_fkey"
            columns: ["addon_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_addon_bindings_addon_variant_id_fkey"
            columns: ["addon_variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "product_addon_bindings_addon_variant_id_fkey"
            columns: ["addon_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_addon_bindings_parent_product_id_fkey"
            columns: ["parent_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_addon_bindings_parent_variant_id_fkey"
            columns: ["parent_variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "product_addon_bindings_parent_variant_id_fkey"
            columns: ["parent_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_batch_inventory: {
        Row: {
          batch_id: string
          id: string
          quantity: number
          updated_at: string | null
          warehouse_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          id?: string
          quantity?: number
          updated_at?: string | null
          warehouse_id: string
        }
        Update: {
          batch_id?: string
          id?: string
          quantity?: number
          updated_at?: string | null
          warehouse_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_batch_inventory_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "product_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_batch_inventory_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      product_batches: {
        Row: {
          batch_number: string | null
          created_at: string
          created_by: string | null
          expiry_date: string | null
          id: string
          note: string | null
          purchase_order_id: string | null
          purchase_order_item_id: string | null
          quantity: number
          received_at: string
          serial_number: string | null
          status: string
          tracking_mode: string
          unit_cost: number
          updated_at: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          batch_number?: string | null
          created_at?: string
          created_by?: string | null
          expiry_date?: string | null
          id?: string
          note?: string | null
          purchase_order_id?: string | null
          purchase_order_item_id?: string | null
          quantity?: number
          received_at?: string
          serial_number?: string | null
          status?: string
          tracking_mode: string
          unit_cost?: number
          updated_at?: string
          variant_id: string
        }
        Update: {
          batch_number?: string | null
          created_at?: string
          created_by?: string | null
          expiry_date?: string | null
          id?: string
          note?: string | null
          purchase_order_id?: string | null
          purchase_order_item_id?: string | null
          quantity?: number
          received_at?: string
          serial_number?: string | null
          status?: string
          tracking_mode?: string
          unit_cost?: number
          updated_at?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_batches_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_batches_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "product_batches_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_batches_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_item_id"]
          },
          {
            foreignKeyName: "product_batches_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_batches_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "product_batches_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_brands: {
        Row: {
          brand_id: string
          is_primary: boolean | null
          product_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          is_primary?: boolean | null
          product_id: string
        }
        Update: {
          brand_id?: string
          is_primary?: boolean | null
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_brands_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_brands_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_category_links: {
        Row: {
          category_id: string
          product_id: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          category_id: string
          product_id: string
          variant_id?: string | null
        }
        Update: {
          category_id?: string
          product_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_category_links_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_category_links_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_category_links_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "product_category_links_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_colors: {
        Row: {
          code: string
          created_at: string | null
          hex_code: string | null
          id: string
          is_active: boolean | null
          name: string
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string | null
          hex_code?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          sort_order?: number | null
        }
        Update: {
          code?: string
          created_at?: string | null
          hex_code?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string
          entity_id: string
          entity_type: string
          external_url: string | null
          id: string
          is_cover: boolean
          sort_order: number
          storage_path: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          entity_id: string
          entity_type: string
          external_url?: string | null
          id?: string
          is_cover?: boolean
          sort_order?: number
          storage_path?: string | null
          url: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          entity_id?: string
          entity_type?: string
          external_url?: string | null
          id?: string
          is_cover?: boolean
          sort_order?: number
          storage_path?: string | null
          url?: string
        }
        Relationships: []
      }
      product_inventory: {
        Row: {
          available_quantity: number
          id: string
          product_id: string
          quantity: number
          suspense_quantity: number
          updated_at: string | null
          variant_id: string | null
          warehouse_id: string
        }
        ComputedFields: never
        Insert: {
          available_quantity?: number
          id?: string
          product_id: string
          quantity?: number
          suspense_quantity?: number
          updated_at?: string | null
          variant_id?: string | null
          warehouse_id: string
        }
        Update: {
          available_quantity?: number
          id?: string
          product_id?: string
          quantity?: number
          suspense_quantity?: number
          updated_at?: string | null
          variant_id?: string | null
          warehouse_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_inventory_product_id_fkey1"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_inventory_variant_id_fkey1"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "product_inventory_variant_id_fkey1"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_inventory_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      product_option_groups: {
        Row: {
          created_at: string
          id: string
          name: string
          product_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          product_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          product_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_option_groups_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_option_values: {
        Row: {
          created_at: string
          group_id: string
          hex_code: string | null
          id: string
          label: string
          sort_order: number
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          hex_code?: string | null
          id?: string
          label: string
          sort_order?: number
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          group_id?: string
          hex_code?: string | null
          id?: string
          label?: string
          sort_order?: number
          updated_at?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_option_values_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "product_option_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      product_series_links: {
        Row: {
          brand_series_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          brand_series_id: string
          product_id: string
        }
        Update: {
          brand_series_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_series_links_brand_series_id_fkey"
            columns: ["brand_series_id"]
            isOneToOne: false
            referencedRelation: "brand_series"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_series_links_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant_options: {
        Row: {
          option_group_id: string
          option_value_id: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          option_group_id: string
          option_value_id: string
          variant_id: string
        }
        Update: {
          option_group_id?: string
          option_value_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_options_option_group_id_fkey"
            columns: ["option_group_id"]
            isOneToOne: false
            referencedRelation: "product_option_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variant_options_option_value_id_fkey"
            columns: ["option_value_id"]
            isOneToOne: false
            referencedRelation: "product_option_values"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variant_options_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "product_variant_options_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          barcode: string | null
          created_at: string
          id: string
          name: string
          product_id: string
          retail_price: number
          sku: string
          sort_order: number
          status: Database["public"]["Enums"]["product_status"]
          tracking_mode: string
          updated_at: string
          volume_m3: number | null
          weight_kg: number | null
          wholesale_price: number
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          created_at?: string
          id?: string
          name: string
          product_id: string
          retail_price?: number
          sku: string
          sort_order?: number
          status?: Database["public"]["Enums"]["product_status"]
          tracking_mode?: string
          updated_at?: string
          volume_m3?: number | null
          weight_kg?: number | null
          wholesale_price?: number
        }
        Update: {
          barcode?: string | null
          created_at?: string
          id?: string
          name?: string
          product_id?: string
          retail_price?: number
          sku?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["product_status"]
          tracking_mode?: string
          updated_at?: string
          volume_m3?: number | null
          weight_kg?: number | null
          wholesale_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          code: string | null
          created_at: string
          default_variant_name_prefix: string | null
          default_variant_sku_prefix: string | null
          description: string | null
          id: string
          is_hidden: boolean
          item_type: string
          name: string
          supplier_id: string | null
          unified_pricing: boolean
          unified_retail_price: number | null
          unified_wholesale_price: number | null
          updated_at: string
          volume_m3: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string
          default_variant_name_prefix?: string | null
          default_variant_sku_prefix?: string | null
          description?: string | null
          id?: string
          is_hidden?: boolean
          item_type?: string
          name: string
          supplier_id?: string | null
          unified_pricing?: boolean
          unified_retail_price?: number | null
          unified_wholesale_price?: number | null
          updated_at?: string
          volume_m3?: number | null
          weight_kg?: number | null
        }
        Update: {
          code?: string | null
          created_at?: string
          default_variant_name_prefix?: string | null
          default_variant_sku_prefix?: string | null
          description?: string | null
          id?: string
          is_hidden?: boolean
          item_type?: string
          name?: string
          supplier_id?: string | null
          unified_pricing?: boolean
          unified_retail_price?: number | null
          unified_wholesale_price?: number | null
          updated_at?: string
          volume_m3?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string | null
          id: string
          line_id: string | null
          phone: string | null
          telegram_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          line_id?: string | null
          phone?: string | null
          telegram_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          line_id?: string | null
          phone?: string | null
          telegram_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      purchase_cost_adjustments: {
        Row: {
          commission_delta: number | null
          created_at: string
          created_by: string | null
          delta_amount: number | null
          id: string
          new_unit_cost: number | null
          old_unit_cost: number | null
          order_item_id: string | null
          purchase_order_id: string
          purchase_order_item_id: string | null
          reason: string | null
          rep_id: string | null
          sales_note_id: string | null
        }
        ComputedFields: never
        Insert: {
          commission_delta?: number | null
          created_at?: string
          created_by?: string | null
          delta_amount?: number | null
          id?: string
          new_unit_cost?: number | null
          old_unit_cost?: number | null
          order_item_id?: string | null
          purchase_order_id: string
          purchase_order_item_id?: string | null
          reason?: string | null
          rep_id?: string | null
          sales_note_id?: string | null
        }
        Update: {
          commission_delta?: number | null
          created_at?: string
          created_by?: string | null
          delta_amount?: number | null
          id?: string
          new_unit_cost?: number | null
          old_unit_cost?: number | null
          order_item_id?: string | null
          purchase_order_id?: string
          purchase_order_item_id?: string | null
          reason?: string | null
          rep_id?: string | null
          sales_note_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_cost_adjustments_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_cost_adjustments_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "purchase_cost_adjustments_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_cost_adjustments_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_item_id"]
          },
          {
            foreignKeyName: "purchase_cost_adjustments_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_cost_adjustments_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_note_detail"
            referencedColumns: ["sales_note_id"]
          },
          {
            foreignKeyName: "purchase_cost_adjustments_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_freight_costs: {
        Row: {
          accounting_entry_id: string | null
          amount: number
          amount_twd: number | null
          created_at: string
          created_by: string | null
          currency: string
          currency_movement_id: string | null
          exchange_rate: number
          freight_type: string
          id: string
          note: string | null
          paid_date: string | null
          payment_account_id: string | null
          payment_status: string
          purchase_order_id: string
          supplier_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accounting_entry_id?: string | null
          amount: number
          amount_twd?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string
          currency_movement_id?: string | null
          exchange_rate?: number
          freight_type: string
          id?: string
          note?: string | null
          paid_date?: string | null
          payment_account_id?: string | null
          payment_status?: string
          purchase_order_id: string
          supplier_id?: string | null
          updated_at?: string
        }
        Update: {
          accounting_entry_id?: string | null
          amount?: number
          amount_twd?: number | null
          created_at?: string
          created_by?: string | null
          currency?: string
          currency_movement_id?: string | null
          exchange_rate?: number
          freight_type?: string
          id?: string
          note?: string | null
          paid_date?: string | null
          payment_account_id?: string | null
          payment_status?: string
          purchase_order_id?: string
          supplier_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_freight_costs_accounting_entry_id_fkey"
            columns: ["accounting_entry_id"]
            isOneToOne: false
            referencedRelation: "accounting_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_freight_costs_currency_movement_id_fkey"
            columns: ["currency_movement_id"]
            isOneToOne: false
            referencedRelation: "currency_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_freight_costs_payment_account_id_fkey"
            columns: ["payment_account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_freight_costs_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "purchase_freight_costs_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_freight_costs_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_items: {
        Row: {
          allocated_freight: number
          consumed_quantity: number
          created_at: string
          freight_manual_weight: number | null
          id: string
          landed_unit_cost: number | null
          original_unit_cost: number | null
          product_id: string | null
          purchase_order_id: string
          quantity: number
          received_quantity: number
          returned_quantity: number
          sort_order: number
          source_order_ids: string[] | null
          source_order_item_ids: string[] | null
          source_quantities: Json | null
          unit_cost: number
          variant_id: string | null
          volume_m3: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          allocated_freight?: number
          consumed_quantity?: number
          created_at?: string
          freight_manual_weight?: number | null
          id?: string
          landed_unit_cost?: number | null
          original_unit_cost?: number | null
          product_id?: string | null
          purchase_order_id: string
          quantity?: number
          received_quantity?: number
          returned_quantity?: number
          sort_order?: number
          source_order_ids?: string[] | null
          source_order_item_ids?: string[] | null
          source_quantities?: Json | null
          unit_cost?: number
          variant_id?: string | null
          volume_m3?: number | null
          weight_kg?: number | null
        }
        Update: {
          allocated_freight?: number
          consumed_quantity?: number
          created_at?: string
          freight_manual_weight?: number | null
          id?: string
          landed_unit_cost?: number | null
          original_unit_cost?: number | null
          product_id?: string | null
          purchase_order_id?: string
          quantity?: number
          received_quantity?: number
          returned_quantity?: number
          sort_order?: number
          source_order_ids?: string[] | null
          source_order_item_ids?: string[] | null
          source_quantities?: Json | null
          unit_cost?: number
          variant_id?: string | null
          volume_m3?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "purchase_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_return_items: {
        Row: {
          credit_amount: number
          id: string
          product_id: string
          purchase_order_item_id: string
          quantity: number
          return_id: string
          unit_cost: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          credit_amount?: number
          id?: string
          product_id: string
          purchase_order_item_id: string
          quantity: number
          return_id: string
          unit_cost?: number
          variant_id?: string | null
        }
        Update: {
          credit_amount?: number
          id?: string
          product_id?: string
          purchase_order_item_id?: string
          quantity?: number
          return_id?: string
          unit_cost?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_return_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_return_items_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_item_id"]
          },
          {
            foreignKeyName: "purchase_order_return_items_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_return_items_return_id_fkey"
            columns: ["return_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_returns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_return_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "purchase_order_return_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_returns: {
        Row: {
          created_at: string
          created_by: string | null
          entry_id: string | null
          id: string
          purchase_order_id: string
          reason: string | null
          reference_code: string | null
          status: string
          total_credit: number
          warehouse_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          entry_id?: string | null
          id?: string
          purchase_order_id: string
          reason?: string | null
          reference_code?: string | null
          status?: string
          total_credit?: number
          warehouse_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entry_id?: string | null
          id?: string
          purchase_order_id?: string
          reason?: string | null
          reference_code?: string | null
          status?: string
          total_credit?: number
          warehouse_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_returns_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_returns_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "accounting_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_returns_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "purchase_order_returns_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_returns_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          created_at: string
          created_by: string
          currency: string
          exchange_rate: number
          expected_date: string | null
          freight_actual_weight: number | null
          freight_allocation_method: string
          freight_allocation_stale: boolean
          freight_weight_factor: number
          id: string
          landed_total_amount: number | null
          notes: string | null
          order_date: string
          origin_country_code: string | null
          original_total_amount: number | null
          purpose: string
          received_date: string | null
          source_purchase_order_id: string | null
          status: Database["public"]["Enums"]["purchase_order_status"]
          supplier_id: string | null
          supplier_order_number: string | null
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          currency?: string
          exchange_rate?: number
          expected_date?: string | null
          freight_actual_weight?: number | null
          freight_allocation_method?: string
          freight_allocation_stale?: boolean
          freight_weight_factor?: number
          id?: string
          landed_total_amount?: number | null
          notes?: string | null
          order_date?: string
          origin_country_code?: string | null
          original_total_amount?: number | null
          purpose?: string
          received_date?: string | null
          source_purchase_order_id?: string | null
          status?: Database["public"]["Enums"]["purchase_order_status"]
          supplier_id?: string | null
          supplier_order_number?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          currency?: string
          exchange_rate?: number
          expected_date?: string | null
          freight_actual_weight?: number | null
          freight_allocation_method?: string
          freight_allocation_stale?: boolean
          freight_weight_factor?: number
          id?: string
          landed_total_amount?: number | null
          notes?: string | null
          order_date?: string
          origin_country_code?: string | null
          original_total_amount?: number | null
          purpose?: string
          received_date?: string | null
          source_purchase_order_id?: string | null
          status?: Database["public"]["Enums"]["purchase_order_status"]
          supplier_id?: string | null
          supplier_order_number?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_source_purchase_order_id_fkey"
            columns: ["source_purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_id"]
          },
          {
            foreignKeyName: "purchase_orders_source_purchase_order_id_fkey"
            columns: ["source_purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      rep_commission_payouts: {
        Row: {
          amount: number
          collection_status: string | null
          created_at: string
          created_by: string | null
          entry_id: string | null
          id: string
          kind: string
          note: string | null
          paid_date: string
          rep_id: string
          sales_note_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          collection_status?: string | null
          created_at?: string
          created_by?: string | null
          entry_id?: string | null
          id?: string
          kind?: string
          note?: string | null
          paid_date?: string
          rep_id: string
          sales_note_id: string
        }
        Update: {
          amount?: number
          collection_status?: string | null
          created_at?: string
          created_by?: string | null
          entry_id?: string | null
          id?: string
          kind?: string
          note?: string | null
          paid_date?: string
          rep_id?: string
          sales_note_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rep_commission_payouts_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "accounting_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rep_commission_payouts_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_note_detail"
            referencedColumns: ["sales_note_id"]
          },
          {
            foreignKeyName: "rep_commission_payouts_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      rep_product_costs: {
        Row: {
          cost: number
          id: string
          product_id: string
          rep_id: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost?: number
          id?: string
          product_id: string
          rep_id: string
          variant_id?: string | null
        }
        Update: {
          cost?: number
          id?: string
          product_id?: string
          rep_id?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "rep_product_costs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rep_product_costs_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "rep_product_costs_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      rep_store_assignments: {
        Row: {
          assigned_at: string
          id: string
          rep_id: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          id?: string
          rep_id: string
          store_id: string
        }
        Update: {
          assigned_at?: string
          id?: string
          rep_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rep_store_assignments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_checklist_library: {
        Row: {
          category: string
          created_at: string
          id: string
          item_name: string
          sort_order: number
          usage_count: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          item_name: string
          sort_order?: number
          usage_count?: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          item_name?: string
          sort_order?: number
          usage_count?: number
        }
        Relationships: []
      }
      repair_device_checklists: {
        Row: {
          category: string
          created_at: string
          id: string
          is_checked: boolean
          item_name: string
          note: string | null
          repair_order_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          is_checked?: boolean
          item_name: string
          note?: string | null
          repair_order_id: string
          sort_order?: number
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          is_checked?: boolean
          item_name?: string
          note?: string | null
          repair_order_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "repair_device_checklists_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_device_checklists_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_order_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_stock_deducted: boolean
          item_type: Database["public"]["Enums"]["repair_item_type"]
          part_name: string | null
          product_id: string | null
          purchase_order_item_id: string | null
          quantity: number
          repair_order_id: string
          repair_part_id: string | null
          service_category: string | null
          service_name: string | null
          sort_order: number
          unit_cost: number
          unit_price: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_stock_deducted?: boolean
          item_type?: Database["public"]["Enums"]["repair_item_type"]
          part_name?: string | null
          product_id?: string | null
          purchase_order_item_id?: string | null
          quantity?: number
          repair_order_id: string
          repair_part_id?: string | null
          service_category?: string | null
          service_name?: string | null
          sort_order?: number
          unit_cost?: number
          unit_price?: number
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_stock_deducted?: boolean
          item_type?: Database["public"]["Enums"]["repair_item_type"]
          part_name?: string | null
          product_id?: string | null
          purchase_order_item_id?: string | null
          quantity?: number
          repair_order_id?: string
          repair_part_id?: string | null
          service_category?: string | null
          service_name?: string | null
          sort_order?: number
          unit_cost?: number
          unit_price?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_order_items_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_detail"
            referencedColumns: ["purchase_order_item_id"]
          },
          {
            foreignKeyName: "repair_order_items_purchase_order_item_id_fkey"
            columns: ["purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_order_items_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_order_items_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_order_items_repair_part_id_fkey"
            columns: ["repair_part_id"]
            isOneToOne: false
            referencedRelation: "repair_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "repair_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          from_status: string | null
          id: string
          note: string | null
          repair_order_id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          repair_order_id: string
          to_status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          repair_order_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_order_status_history_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_order_status_history_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_orders: {
        Row: {
          assigned_to: string | null
          code: string | null
          completed_at: string | null
          created_at: string
          created_by: string | null
          customer_email: string | null
          customer_name: string | null
          customer_notes: string | null
          customer_phone: string | null
          delivered_at: string | null
          deposit: number
          device_color: string | null
          device_condition: string | null
          device_imei: string | null
          device_lock_type: string
          device_model_id: string | null
          device_passcode: string | null
          device_passcode_pattern: string | null
          device_ram: string | null
          device_sn: string | null
          device_specs: Json | null
          device_storage: string | null
          diagnosed_at: string | null
          diagnostic_result: string | null
          discount: number
          id: string
          internal_notes: string | null
          labor_fee: number
          order_date: string
          parts_cost: number
          payment_method: string | null
          payment_status: string
          reported_issue: string | null
          source_store_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["repair_order_status"]
          store_id: string | null
          total_cost: number
          total_price: number
          updated_at: string
          updated_by: string | null
          can_access_repair_order: boolean | null
        }
        ComputedFields: "can_access_repair_order"
        Insert: {
          assigned_to?: string | null
          code?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_notes?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          deposit?: number
          device_color?: string | null
          device_condition?: string | null
          device_imei?: string | null
          device_lock_type?: string
          device_model_id?: string | null
          device_passcode?: string | null
          device_passcode_pattern?: string | null
          device_ram?: string | null
          device_sn?: string | null
          device_specs?: Json | null
          device_storage?: string | null
          diagnosed_at?: string | null
          diagnostic_result?: string | null
          discount?: number
          id?: string
          internal_notes?: string | null
          labor_fee?: number
          order_date?: string
          parts_cost?: number
          payment_method?: string | null
          payment_status?: string
          reported_issue?: string | null
          source_store_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["repair_order_status"]
          store_id?: string | null
          total_cost?: number
          total_price?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          assigned_to?: string | null
          code?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_notes?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          deposit?: number
          device_color?: string | null
          device_condition?: string | null
          device_imei?: string | null
          device_lock_type?: string
          device_model_id?: string | null
          device_passcode?: string | null
          device_passcode_pattern?: string | null
          device_ram?: string | null
          device_sn?: string | null
          device_specs?: Json | null
          device_storage?: string | null
          diagnosed_at?: string | null
          diagnostic_result?: string | null
          discount?: number
          id?: string
          internal_notes?: string | null
          labor_fee?: number
          order_date?: string
          parts_cost?: number
          payment_method?: string | null
          payment_status?: string
          reported_issue?: string | null
          source_store_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["repair_order_status"]
          store_id?: string | null
          total_cost?: number
          total_price?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_orders_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_orders_source_store_id_fkey"
            columns: ["source_store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_part_device_models: {
        Row: {
          device_model_id: string
          repair_part_id: string
        }
        ComputedFields: never
        Insert: {
          device_model_id: string
          repair_part_id: string
        }
        Update: {
          device_model_id?: string
          repair_part_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_part_device_models_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_part_device_models_repair_part_id_fkey"
            columns: ["repair_part_id"]
            isOneToOne: false
            referencedRelation: "repair_parts"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_part_variants: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          product_id: string
          repair_part_id: string
          sort_order: number
          spec_label: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          product_id: string
          repair_part_id: string
          sort_order?: number
          spec_label?: string | null
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          product_id?: string
          repair_part_id?: string
          sort_order?: number
          spec_label?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_part_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_part_variants_repair_part_id_fkey"
            columns: ["repair_part_id"]
            isOneToOne: false
            referencedRelation: "repair_parts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_part_variants_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "repair_part_variants_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_parts: {
        Row: {
          created_at: string
          default_unit_cost: number
          default_unit_price: number
          description: string | null
          device_model_id: string | null
          id: string
          is_active: boolean
          name: string
          sort_order: number
          supplier_id: string | null
          updated_at: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_unit_cost?: number
          default_unit_price?: number
          description?: string | null
          device_model_id?: string | null
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          supplier_id?: string | null
          updated_at?: string
          version?: string | null
        }
        Update: {
          created_at?: string
          default_unit_cost?: number
          default_unit_price?: number
          description?: string | null
          device_model_id?: string | null
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          supplier_id?: string | null
          updated_at?: string
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "repair_parts_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_parts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_note_items: {
        Row: {
          created_at: string
          id: string
          inventory_source_type: string
          order_item_id: string
          quantity: number
          returned_quantity: number
          sales_note_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          inventory_source_type?: string
          order_item_id: string
          quantity: number
          returned_quantity?: number
          sales_note_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          inventory_source_type?: string
          order_item_id?: string
          quantity?: number
          returned_quantity?: number
          sales_note_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_note_items_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_note_items_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_note_detail"
            referencedColumns: ["sales_note_id"]
          },
          {
            foreignKeyName: "sales_note_items_sales_note_id_fkey"
            columns: ["sales_note_id"]
            isOneToOne: false
            referencedRelation: "sales_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_notes: {
        Row: {
          access_token: string | null
          code: string | null
          created_at: string
          created_by: string
          delivery_method_code: string | null
          delivery_method_id: string | null
          delivery_method_title: string | null
          delivery_type: string | null
          id: string
          notes: string | null
          payment_status: string
          received_at: string | null
          received_by: string | null
          shipped_at: string | null
          shipping_address: Json | null
          shipping_cost: number
          shipping_fee: number
          status: Database["public"]["Enums"]["sales_note_status"]
          store_id: string
          updated_at: string
          warehouse_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          code?: string | null
          created_at?: string
          created_by: string
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          delivery_type?: string | null
          id?: string
          notes?: string | null
          payment_status?: string
          received_at?: string | null
          received_by?: string | null
          shipped_at?: string | null
          shipping_address?: Json | null
          shipping_cost?: number
          shipping_fee?: number
          status?: Database["public"]["Enums"]["sales_note_status"]
          store_id: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Update: {
          access_token?: string | null
          code?: string | null
          created_at?: string
          created_by?: string
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          delivery_type?: string | null
          id?: string
          notes?: string | null
          payment_status?: string
          received_at?: string | null
          received_by?: string | null
          shipped_at?: string | null
          shipping_address?: Json | null
          shipping_cost?: number
          shipping_fee?: number
          status?: Database["public"]["Enums"]["sales_note_status"]
          store_id?: string
          updated_at?: string
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_notes_delivery_method_id_fkey"
            columns: ["delivery_method_id"]
            isOneToOne: false
            referencedRelation: "delivery_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_notes_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_notes_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      scrape_decisions: {
        Row: {
          action: string
          decided_at: string | null
          id: string
          note: string | null
          supplier_id: string
          vendor_product_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          decided_at?: string | null
          id?: string
          note?: string | null
          supplier_id: string
          vendor_product_id: string
        }
        Update: {
          action?: string
          decided_at?: string | null
          id?: string
          note?: string | null
          supplier_id?: string
          vendor_product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scrape_decisions_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      shipments: {
        Row: {
          cost: number
          created_at: string
          created_by: string | null
          delivery_method_code: string | null
          delivery_method_id: string | null
          delivery_method_title: string | null
          doc_id: string
          doc_type: string
          fee: number
          fee_payment: string
          id: string
          note: string | null
          shipped_at: string | null
          tracking_company: string | null
          tracking_number: string | null
          tracking_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost?: number
          created_at?: string
          created_by?: string | null
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          doc_id: string
          doc_type: string
          fee?: number
          fee_payment?: string
          id?: string
          note?: string | null
          shipped_at?: string | null
          tracking_company?: string | null
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Update: {
          cost?: number
          created_at?: string
          created_by?: string | null
          delivery_method_code?: string | null
          delivery_method_id?: string | null
          delivery_method_title?: string | null
          doc_id?: string
          doc_type?: string
          fee?: number
          fee_payment?: string
          id?: string
          note?: string | null
          shipped_at?: string | null
          tracking_company?: string | null
          tracking_number?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipments_delivery_method_id_fkey"
            columns: ["delivery_method_id"]
            isOneToOne: false
            referencedRelation: "delivery_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_pool: {
        Row: {
          created_at: string
          created_by: string
          id: string
          order_item_id: string
          quantity: number
          sort_order: number
          store_id: string
          warehouse_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          order_item_id: string
          quantity: number
          sort_order?: number
          store_id: string
          warehouse_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          order_item_id?: string
          quantity?: number
          sort_order?: number
          store_id?: string
          warehouse_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "shipping_pool_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipping_pool_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipping_pool_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_settlement_periods: {
        Row: {
          carrier_product_id: string | null
          created_at: string
          created_by: string | null
          entry_id: string | null
          id: string
          is_settled: boolean
          note: string | null
          period_end: string
          period_start: string
          settled_at: string | null
          supplier_id: string | null
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          carrier_product_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_id?: string | null
          id?: string
          is_settled?: boolean
          note?: string | null
          period_end: string
          period_start: string
          settled_at?: string | null
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          carrier_product_id?: string | null
          created_at?: string
          created_by?: string | null
          entry_id?: string | null
          id?: string
          is_settled?: boolean
          note?: string | null
          period_end?: string
          period_start?: string
          settled_at?: string | null
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shipping_settlement_periods_carrier_product_id_fkey"
            columns: ["carrier_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipping_settlement_periods_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "accounting_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shipping_settlement_periods_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      specification_definitions: {
        Row: {
          configuration: Json | null
          created_at: string | null
          default_value: string | null
          dsl_schema_json: Json | null
          expected_type: Database["public"]["Enums"]["spec_value_type"]
          id: string
          name: string
          options: Json | null
          sort_order: number | null
          type: string
          updated_at: string | null
          version: number
        }
        ComputedFields: never
        Insert: {
          configuration?: Json | null
          created_at?: string | null
          default_value?: string | null
          dsl_schema_json?: Json | null
          expected_type?: Database["public"]["Enums"]["spec_value_type"]
          id?: string
          name: string
          options?: Json | null
          sort_order?: number | null
          type: string
          updated_at?: string | null
          version?: number
        }
        Update: {
          configuration?: Json | null
          created_at?: string | null
          default_value?: string | null
          dsl_schema_json?: Json | null
          expected_type?: Database["public"]["Enums"]["spec_value_type"]
          id?: string
          name?: string
          options?: Json | null
          sort_order?: number | null
          type?: string
          updated_at?: string | null
          version?: number
        }
        Relationships: []
      }
      specification_triggers: {
        Row: {
          condition_dsl: NonNullable<Json>
          created_at: string | null
          id: string
          max_depth_limit: number | null
          priority: number | null
          relation_type: string
          source_spec_id: string
          target_spec_id: string
        }
        ComputedFields: never
        Insert: {
          condition_dsl?: NonNullable<Json>
          created_at?: string | null
          id?: string
          max_depth_limit?: number | null
          priority?: number | null
          relation_type?: string
          source_spec_id: string
          target_spec_id: string
        }
        Update: {
          condition_dsl?: NonNullable<Json>
          created_at?: string | null
          id?: string
          max_depth_limit?: number | null
          priority?: number | null
          relation_type?: string
          source_spec_id?: string
          target_spec_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "specification_triggers_source_spec_id_fkey"
            columns: ["source_spec_id"]
            isOneToOne: false
            referencedRelation: "specification_definitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "specification_triggers_target_spec_id_fkey"
            columns: ["target_spec_id"]
            isOneToOne: false
            referencedRelation: "specification_definitions"
            referencedColumns: ["id"]
          },
        ]
      }
      store_products: {
        Row: {
          brand: string | null
          created_at: string
          id: string
          product_id: string
          retail_price: number | null
          updated_at: string
          variant_id: string | null
          wholesale_price: number | null
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          created_at?: string
          id?: string
          product_id: string
          retail_price?: number | null
          updated_at?: string
          variant_id?: string | null
          wholesale_price?: number | null
        }
        Update: {
          brand?: string | null
          created_at?: string
          id?: string
          product_id?: string
          retail_price?: number | null
          updated_at?: string
          variant_id?: string | null
          wholesale_price?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "store_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_products_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "store_products_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      store_users: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["store_role"]
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["store_role"]
          store_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["store_role"]
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_users_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_items: {
        Row: {
          created_at: string | null
          display_name: string
          id: string
          model_id: string | null
          product_id: string | null
          slug: string
          status: string | null
          updated_at: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_name: string
          id?: string
          model_id?: string | null
          product_id?: string | null
          slug: string
          status?: string | null
          updated_at?: string | null
          variant_id?: string | null
        }
        Update: {
          created_at?: string | null
          display_name?: string
          id?: string
          model_id?: string | null
          product_id?: string | null
          slug?: string
          status?: string | null
          updated_at?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "storefront_items_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "storefront_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "storefront_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "storefront_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      storefront_pages: {
        Row: {
          blocks: NonNullable<Json>
          id: string
          slug: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          blocks?: NonNullable<Json>
          id?: string
          slug: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          blocks?: NonNullable<Json>
          id?: string
          slug?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      stores: {
        Row: {
          address: string | null
          brand: string | null
          business_address: string | null
          business_city: string | null
          business_district: string | null
          business_postal_code: string | null
          city: string | null
          code: string | null
          created_at: string
          default_delivery_method_id: string | null
          default_delivery_type: string | null
          delivery_address_matches_business: boolean
          district: string | null
          id: string
          name: string
          owner_id: string | null
          phone: string | null
          postal_code: string | null
          recipient: string | null
          tax_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          brand?: string | null
          business_address?: string | null
          business_city?: string | null
          business_district?: string | null
          business_postal_code?: string | null
          city?: string | null
          code?: string | null
          created_at?: string
          default_delivery_method_id?: string | null
          default_delivery_type?: string | null
          delivery_address_matches_business?: boolean
          district?: string | null
          id?: string
          name: string
          owner_id?: string | null
          phone?: string | null
          postal_code?: string | null
          recipient?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          brand?: string | null
          business_address?: string | null
          business_city?: string | null
          business_district?: string | null
          business_postal_code?: string | null
          city?: string | null
          code?: string | null
          created_at?: string
          default_delivery_method_id?: string | null
          default_delivery_type?: string | null
          delivery_address_matches_business?: boolean
          district?: string | null
          id?: string
          name?: string
          owner_id?: string | null
          phone?: string | null
          postal_code?: string | null
          recipient?: string | null
          tax_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stores_default_delivery_method_id_fkey"
            columns: ["default_delivery_method_id"]
            isOneToOne: false
            referencedRelation: "delivery_methods"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_import_configs: {
        Row: {
          created_at: string | null
          header_row: number | null
          id: string
          mapping_config: NonNullable<Json>
          supplier_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          header_row?: number | null
          id?: string
          mapping_config: NonNullable<Json>
          supplier_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          header_row?: number | null
          id?: string
          mapping_config?: NonNullable<Json>
          supplier_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_import_configs_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: true
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_product_mappings: {
        Row: {
          created_at: string | null
          id: string
          internal_product_id: string
          internal_variant_id: string | null
          is_primary: boolean
          supplier_id: string
          updated_at: string | null
          vendor_product_id: string | null
          vendor_product_name: string | null
          vendor_unit_cost: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          internal_product_id: string
          internal_variant_id?: string | null
          is_primary?: boolean
          supplier_id: string
          updated_at?: string | null
          vendor_product_id?: string | null
          vendor_product_name?: string | null
          vendor_unit_cost?: number | null
        }
        Update: {
          created_at?: string | null
          id?: string
          internal_product_id?: string
          internal_variant_id?: string | null
          is_primary?: boolean
          supplier_id?: string
          updated_at?: string | null
          vendor_product_id?: string | null
          vendor_product_name?: string | null
          vendor_unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_product_mappings_internal_product_id_fkey"
            columns: ["internal_product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_product_mappings_internal_variant_id_fkey"
            columns: ["internal_variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "supplier_product_mappings_internal_variant_id_fkey"
            columns: ["internal_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_product_mappings_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_name: string | null
          country_code: string | null
          created_at: string
          currency: string
          email: string | null
          id: string
          is_active: boolean
          is_logistics_company: boolean
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_name?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_logistics_company?: boolean
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_name?: string | null
          country_code?: string | null
          created_at?: string
          currency?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_logistics_company?: boolean
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_country_code_fkey"
            columns: ["country_code"]
            isOneToOne: false
            referencedRelation: "countries"
            referencedColumns: ["code"]
          },
        ]
      }
      system_sequences: {
        Row: {
          current_value: number
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          current_value?: number
          name: string
          updated_at?: string
        }
        Update: {
          current_value?: number
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      table_template_variants: {
        Row: {
          id: string
          sort_order: number | null
          template_id: string
          variant_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          sort_order?: number | null
          template_id: string
          variant_id: string
        }
        Update: {
          id?: string
          sort_order?: number | null
          template_id?: string
          variant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_template_variants_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "table_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_template_variants_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "table_template_variants_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      table_templates: {
        Row: {
          col_config: NonNullable<Json>
          created_at: string | null
          description: string | null
          id: string
          name: string
          row_config: NonNullable<Json>
          tab_config: Json | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          col_config: NonNullable<Json>
          created_at?: string | null
          description?: string | null
          id?: string
          name: string
          row_config: NonNullable<Json>
          tab_config?: Json | null
          updated_at?: string | null
        }
        Update: {
          col_config?: NonNullable<Json>
          created_at?: string | null
          description?: string | null
          id?: string
          name?: string
          row_config?: NonNullable<Json>
          tab_config?: Json | null
          updated_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          commission_rate: number
          created_at: string
          id: string
          role: Database["public"]["Enums"]["system_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["system_role"]
          user_id: string
        }
        Update: {
          commission_rate?: number
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["system_role"]
          user_id?: string
        }
        Relationships: []
      }
      warehouses: {
        Row: {
          code: string
          created_at: string
          id: string
          include_in_actual: boolean
          include_in_available: boolean
          is_active: boolean
          name: string
          sort_order: number
          type: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          include_in_actual?: boolean
          include_in_available?: boolean
          is_active?: boolean
          name: string
          sort_order?: number
          type?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          include_in_actual?: boolean
          include_in_available?: boolean
          is_active?: boolean
          name?: string
          sort_order?: number
          type?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      consignment_order_item_summary: {
        Row: {
          consignment_order_id: string | null
          consignment_order_item_id: string | null
          direction: string | null
          estimated_remaining_value: number | null
          order_quantity: number | null
          product_id: string | null
          received_quantity: number | null
          remaining_quantity: number | null
          returned_from_store: number | null
          returned_to_supplier: number | null
          shipped_quantity: number | null
          sold_quantity: number | null
          unit_cost: number | null
          unit_price: number | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "consignment_order_items_consignment_order_id_fkey"
            columns: ["consignment_order_id"]
            isOneToOne: false
            referencedRelation: "consignment_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "consignment_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "consignment_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      device_model_exclusions: {
        Row: {
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string | null
          model_id: string | null
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          entity_id?: never
          entity_type?: never
          id?: string | null
          model_id?: string | null
          reason?: string | null
        }
        Update: {
          created_at?: string | null
          entity_id?: never
          entity_type?: never
          id?: string | null
          model_id?: string | null
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_model_relations_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
        ]
      }
      device_model_group_links: {
        Row: {
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          group_id: string | null
          id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          entity_id?: never
          entity_type?: never
          group_id?: string | null
          id?: string | null
        }
        Update: {
          created_at?: string | null
          entity_id?: never
          entity_type?: never
          group_id?: string | null
          id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_model_relations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "device_model_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      device_model_links: {
        Row: {
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string | null
          model_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          entity_id?: never
          entity_type?: never
          id?: string | null
          model_id?: string | null
        }
        Update: {
          created_at?: string | null
          entity_id?: never
          entity_type?: never
          id?: string | null
          model_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entity_model_relations_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
        ]
      }
      order_demand_summary: {
        Row: {
          order_count: number | null
          pending_quantity: number | null
          product_id: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_shipment_status: {
        Row: {
          order_id: string | null
          shipment_status: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      order_totals: {
        Row: {
          item_count: number | null
          order_id: string | null
          total_amount: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      product_effective_models: {
        Row: {
          group_id: string | null
          model_brand_id: string | null
          model_brand_name: string | null
          model_id: string | null
          model_name: string | null
          product_id: string | null
          source: string | null
          variant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "device_models_brand_id_fkey"
            columns: ["model_brand_id"]
            isOneToOne: false
            referencedRelation: "device_brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_effective_models_base: {
        Row: {
          group_id: string | null
          model_id: string | null
          product_id: string | null
          source: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      product_inventory_detail: {
        Row: {
          id: string | null
          item_type: string | null
          product_code: string | null
          product_id: string | null
          product_name: string | null
          quantity: number | null
          retail_price: number | null
          suspense_quantity: number | null
          updated_at: string | null
          variant_id: string | null
          variant_name: string | null
          variant_sku: string | null
          warehouse_code: string | null
          warehouse_id: string | null
          warehouse_name: string | null
          warehouse_type: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "product_inventory_product_id_fkey1"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_inventory_variant_id_fkey1"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "product_inventory_variant_id_fkey1"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_inventory_warehouse_id_fkey"
            columns: ["warehouse_id"]
            isOneToOne: false
            referencedRelation: "warehouses"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_order_detail: {
        Row: {
          expected_date: string | null
          order_date: string | null
          product_id: string | null
          product_name: string | null
          purchase_order_id: string | null
          purchase_order_item_id: string | null
          purpose: string | null
          quantity: number | null
          received_date: string | null
          received_quantity: number | null
          returned_quantity: number | null
          sort_order: number | null
          source_order_ids: string[] | null
          source_quantities: Json | null
          status: Database["public"]["Enums"]["purchase_order_status"] | null
          supplier_id: string | null
          supplier_name: string | null
          supplier_order_number: string | null
          total_amount: number | null
          unit_cost: number | null
          variant_id: string | null
          variant_name: string | null
          variant_sku: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "purchase_order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      rep_commission_summary: {
        Row: {
          commission_amount: number | null
          cost: number | null
          order_id: string | null
          revenue: number | null
          sales_rep_id: string | null
          store_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_order_items_summary: {
        Row: {
          item_count: number | null
          parts_cost: number | null
          parts_revenue: number | null
          repair_order_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "repair_order_items_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_order_summary"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_order_items_repair_order_id_fkey"
            columns: ["repair_order_id"]
            isOneToOne: false
            referencedRelation: "repair_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      repair_order_summary: {
        Row: {
          assigned_to: string | null
          assigned_to_email: string | null
          code: string | null
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          created_by_email: string | null
          customer_email: string | null
          customer_name: string | null
          customer_notes: string | null
          customer_phone: string | null
          delivered_at: string | null
          deposit: number | null
          device_brand_name: string | null
          device_color: string | null
          device_condition: string | null
          device_imei: string | null
          device_model_id: string | null
          device_model_name: string | null
          device_passcode: string | null
          device_ram: string | null
          device_screen_size: string | null
          device_sn: string | null
          device_specifications: Json | null
          device_specs: Json | null
          device_storage: string | null
          device_type: string | null
          diagnosed_at: string | null
          diagnostic_result: string | null
          discount: number | null
          final_price: number | null
          id: string | null
          internal_notes: string | null
          labor_fee: number | null
          parts_cost: number | null
          payment_method: string | null
          profit: number | null
          profit_margin_percent: number | null
          reported_issue: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["repair_order_status"] | null
          store_id: string | null
          total_cost: number | null
          total_price: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "repair_orders_device_model_id_fkey"
            columns: ["device_model_id"]
            isOneToOne: false
            referencedRelation: "device_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_note_detail: {
        Row: {
          access_token: string | null
          code: string | null
          inventory_source_type: string | null
          line_note: string | null
          line_type: string | null
          order_item_id: string | null
          order_quantity: number | null
          payment_status: string | null
          product_id: string | null
          product_name: string | null
          quantity: number | null
          received_at: string | null
          returned_quantity: number | null
          sales_note_id: string | null
          sales_note_item_id: string | null
          shipped_at: string | null
          shipping_fee: number | null
          sort_order: number | null
          status: Database["public"]["Enums"]["sales_note_status"] | null
          store_id: string | null
          store_name: string | null
          unit_price: number | null
          variant_id: string | null
          variant_name: string | null
          variant_sku: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_effective_models"
            referencedColumns: ["variant_id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_note_items_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_notes_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_sales_summary: {
        Row: {
          note_count: number | null
          revenue: number | null
          store_id: string | null
          unpaid_amount: number | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sales_notes_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      _backfill_match_batches: {
        Args: {
          p_available_qty: number
          p_new_batch_id: string
          p_product_id: string
          p_purchase_order_item_id: string
          p_receipt_id?: string
          p_variant_id: string
        }
        Returns: Json
      }
      _backfill_match_po_items: {
        Args: { p_available_qty?: number; p_purchase_order_item_id: string }
        Returns: Json
      }
      _check_commission_adjustment: {
        Args: {
          p_created_by?: string
          p_new_unit_cost: number
          p_old_unit_cost: number
          p_order_item_id: string
        }
        Returns: Json
      }
      _consume_currency_fifo: {
        Args: {
          p_account_id: string
          p_amount: number
          p_receipt_id: string
          p_reference_id: string
          p_source_type: string
          p_transaction_date: string
        }
        Returns: Json
      }
      _consume_fifo_batches: {
        Args: {
          p_created_by?: string
          p_is_suspense?: boolean
          p_order_item_id?: string
          p_product_id: string
          p_quantity: number
          p_reference_code?: string
          p_source_id?: string
          p_source_type: string
          p_variant_id: string
          p_warehouse_id: string
        }
        Returns: Json
      }
      _debug_update_po: { Args: { p_src_ids: Json }; Returns: Json }
      _po_allocate_freight: {
        Args: { p_actor?: string; p_dry_run?: boolean; p_po_id: string }
        Returns: Json
      }
      _po_create_with_items: {
        Args: {
          p_created_by: string
          p_expected_date: string
          p_items: Json
          p_notes: string
          p_order_date: string
          p_purpose: string
          p_status: string
          p_supplier_id: string
          p_supplier_order_number: string
        }
        Returns: Json
      }
      _po_resolve_item: {
        Args: {
          p_item_name?: string
          p_sku?: string
          p_supplier_id?: string
          p_vendor_product_id?: string
        }
        Returns: Json
      }
      _receive_return_to_stock: {
        Args: {
          p_created_by?: string
          p_note?: string
          p_order_item_id?: string
          p_product_id: string
          p_quantity?: number
          p_reference_code?: string
          p_sales_note_id?: string
          p_variant_id?: string
          p_warehouse_id?: string
        }
        Returns: undefined
      }
      _recompute_doc_shipping: {
        Args: { p_doc_id: string; p_doc_type: string }
        Returns: Json
      }
      _resolve_delivery: {
        Args: {
          p_delivery_method_id?: string
          p_delivery_type?: string
          p_use_method_type_fallback?: boolean
        }
        Returns: Json
      }
      _ship_stock_movements: {
        Args: {
          p_consignment_order_id?: string
          p_consignment_order_item_id?: string
          p_created_by?: string
          p_inventory_owner?: string
          p_order_item_id?: string
          p_product_id: string
          p_quantity: number
          p_reference_code?: string
          p_sales_note_id?: string
          p_source_type: string
          p_variant_id: string
          p_warehouse_id: string
        }
        Returns: undefined
      }
      accept_invitation: {
        Args: { p_invitation_id: string }
        Returns: undefined
      }
      add_po_to_consolidation: {
        Args: {
          p_consolidation_shipment_id: string
          p_consolidation_weight?: number
          p_purchase_order_id: string
        }
        Returns: Json
      }
      adjust_inventory:
        | {
            Args: {
              p_created_by: string
              p_id: string
              p_new_quantity: number
              p_note?: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_created_by: string
              p_id: string
              p_new_quantity: number
              p_note?: string
              p_unit_cost?: number
            }
            Returns: undefined
          }
      allocate_inventory: {
        Args: {
          p_created_by?: string
          p_order_item_id?: string
          p_product_id: string
          p_quantity: number
          p_reference_code?: string
          p_sales_note_id?: string
          p_source?: string
          p_unit_price?: number
          p_variant_id: string
          p_warehouse_id?: string
        }
        Returns: Json
      }
      allocate_purchase_freight: {
        Args: { p_apply?: boolean; p_purchase_order_id: string }
        Returns: Json
      }
      batch_order_purchase_orders: {
        Args: { p_order_ids: string[] }
        Returns: Json
      }
      batch_upsert_product_options: {
        Args: {
          p_groups: Json
          p_model_relations: Json
          p_product_id: string
          p_variant_options: Json
          p_variants: Json
        }
        Returns: Json
      }
      bind_user_to_store: {
        Args: { p_role: string; p_store_id: string; p_user_id: string }
        Returns: undefined
      }
      bump_data_version: {
        Args: { p_source_table?: string; p_table_name: string }
        Returns: undefined
      }
      can_access_repair_order: {
        Args: {
          p_order: Omit<
            Database["public"]["Tables"]["repair_orders"]["Row"],
            Database["public"]["Tables"]["repair_orders"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      cancel_order_items: {
        Args: { p_item_ids: string[]; p_target_status: string }
        Returns: Json
      }
      check_rep_cost_guard: {
        Args: { p_product_id: string; p_rep_id: string; p_variant_id?: string }
        Returns: Json
      }
      cleanup_category_spec_values: {
        Args: { p_active_spec_ids: string[]; p_category_id: string }
        Returns: undefined
      }
      cleanup_expired_invitations: {
        Args: Record<PropertyKey, never>
        Returns: {
          deleted_count: number
        }[]
      }
      compare_product_row: {
        Args: { p_code: string; p_description: string; p_name: string }
        Returns: string[]
      }
      confirm_consignment_receipt: {
        Args: { p_consignment_order_id: string; p_received_by: string }
        Returns: undefined
      }
      confirm_consignment_sales: {
        Args: { p_confirmed_by: string; p_report_ids: string[] }
        Returns: number
      }
      confirm_orders: { Args: { p_order_ids: string[] }; Returns: Json }
      consume_currency_fifo: {
        Args: {
          p_account_id: string
          p_amount: number
          p_receipt_id: string
          p_reference_id: string
          p_source_type: string
          p_transaction_date: string
        }
        Returns: Json
      }
      convert_order_to_consignment_draft: {
        Args: { p_created_by: string; p_order_id: string }
        Returns: Json
      }
      correct_sales_note: {
        Args: {
          p_created_by?: string
          p_items_to_add?: Json
          p_items_to_remove?: Json
          p_new_items?: Json
          p_price_updates?: Json
          p_sales_note_id: string
        }
        Returns: Json
      }
      create_consignment_send_draft: {
        Args: {
          p_created_by?: string
          p_items: Json
          p_notes?: string
          p_store_id: string
        }
        Returns: Json
      }
      create_consignment_shipment: {
        Args: {
          p_consignment_order_id: string
          p_created_by: string
          p_delivery_method_id?: string
          p_delivery_type?: string
          p_lots?: Json
          p_notes?: string
          p_shipped_at?: string
          p_shipping_address?: Json
          p_shipping_cost?: number
          p_shipping_fee?: number
          p_tracking_company?: string
          p_tracking_number?: string
          p_tracking_url?: string
        }
        Returns: Json
      }
      create_consignment_shipment_layer: {
        Args: {
          p_created_by: string
          p_delivery_method_id?: string
          p_delivery_type?: string
          p_notes?: string
          p_order_items: Json
          p_shipped_at?: string
          p_shipping_address?: Json
          p_shipping_cost?: number
          p_shipping_fee?: number
          p_store_id: string
          p_tracking_company?: string
          p_tracking_number?: string
          p_tracking_url?: string
          p_warehouse_id?: string
        }
        Returns: undefined
      }
      create_consolidation_shipment: {
        Args: {
          p_created_by?: string
          p_customs_clearance_number?: string
          p_date?: string
          p_name: string
          p_note?: string
          p_shipping_type?: string
          p_warehouse_name?: string
        }
        Returns: Json
      }
      create_currency_inbound: {
        Args: {
          p_account_id: string
          p_amount: number
          p_exchange_rate: number
          p_receipt_id: string
          p_source_id: string
          p_source_type: string
          p_transaction_date: string
        }
        Returns: Json
      }
      create_customer_statement_share: {
        Args: {
          p_created_by: string
          p_date_from: string
          p_date_to: string
          p_store_ids: string[]
          p_title: string
        }
        Returns: Json
      }
      create_device_model_group: {
        Args: { p_description?: string; p_name: string }
        Returns: Json
      }
      create_order_with_sales_note: {
        Args: {
          p_consignment_mode?: boolean
          p_created_by: string
          p_delivery_method_id?: string
          p_delivery_type?: string
          p_items?: Json
          p_lots?: Json
          p_notes?: string
          p_shipped_at?: string
          p_shipping_address?: Json
          p_shipping_cost?: number
          p_shipping_fee?: number
          p_store_id: string
          p_tracking_company?: string
          p_tracking_number?: string
          p_tracking_url?: string
          p_warehouse_id?: string
        }
        Returns: Json
      }
      create_purchase_order_with_items: {
        Args: {
          p_created_by?: string
          p_expected_date?: string
          p_items?: Json
          p_notes?: string
          p_order_date?: string
          p_purpose?: string
          p_status?: string
          p_supplier_id: string
          p_supplier_order_number?: string
        }
        Returns: Json
      }
      create_purchase_return_with_items: {
        Args: {
          p_created_by?: string
          p_items: Json
          p_notes?: string
          p_order_date?: string
          p_supplier_id: string
        }
        Returns: Json
      }
      create_repair_order_with_items: {
        Args: {
          p_assigned_to: string
          p_checklists: Json
          p_created_by: string
          p_customer_email: string
          p_customer_name: string
          p_customer_notes: string
          p_customer_phone: string
          p_device_lock_type: string
          p_device_model_id: string
          p_device_passcode: string
          p_device_passcode_pattern: string
          p_discount: number
          p_items: Json
          p_order_date: string
          p_source_store_id: string
          p_status: string
          p_store_id: string
        }
        Returns: Json
      }
      create_repair_part_with_product: {
        Args: {
          p_category_ids: string[]
          p_create_product: boolean
          p_default_unit_cost: number
          p_default_unit_price: number
          p_description: string
          p_device_model_id: string
          p_device_model_ids: string[]
          p_is_active: boolean
          p_links: Json
          p_name: string
          p_sort_order: number
          p_spec_values: Json
          p_supplier_id: string
          p_variants?: Json
          p_version: string
        }
        Returns: Json
      }
      deduct_repair_part_stock: {
        Args: {
          p_created_by: string
          p_item_id: string
          p_product_id: string
          p_purchase_order_item_id?: string
          p_quantity: number
          p_repair_order_id: string
          p_variant_id: string
        }
        Returns: Json
      }
      delete_accounting_entry: { Args: { p_entry_id: string }; Returns: Json }
      delete_consignment_draft_if_clean: {
        Args: { p_consignment_order_id: string }
        Returns: Json
      }
      delete_consolidation_freight_cost: {
        Args: { p_id: string }
        Returns: Json
      }
      delete_consolidation_shipment: { Args: { p_id: string }; Returns: Json }
      delete_currency_consume: {
        Args: { p_movement_id: string }
        Returns: Json
      }
      delete_currency_exchange: {
        Args: { p_movement_id: string }
        Returns: Json
      }
      delete_currency_inbound: {
        Args: { p_movement_id: string }
        Returns: Json
      }
      delete_currency_transfer: {
        Args: { p_movement_id: string }
        Returns: Json
      }
      delete_device_model_group: { Args: { p_id: string }; Returns: Json }
      delete_order_if_unadopted: {
        Args: { p_allow_consignment_mirror?: boolean; p_order_id: string }
        Returns: Json
      }
      delete_product_if_safe: { Args: { p_product_id: string }; Returns: Json }
      delete_purchase_freight_cost: { Args: { p_id: string }; Returns: Json }
      delete_purchase_order_if_empty: {
        Args: { p_purchase_order_id: string }
        Returns: Json
      }
      delete_purchase_order_item_if_safe: {
        Args: { p_item_id: string }
        Returns: Json
      }
      delete_repair_order_if_safe: {
        Args: { p_repair_order_id: string }
        Returns: Json
      }
      delete_repair_part_if_safe: { Args: { p_part_id: string }; Returns: Json }
      delete_sales_note: { Args: { p_sales_note_id: string }; Returns: Json }
      delete_shipment: { Args: { p_shipment_id: string }; Returns: Json }
      delete_variant_if_safe: { Args: { p_variant_id: string }; Returns: Json }
      direct_ship_orders:
        | {
            Args: {
              p_created_by: string
              p_delivery_method_id?: string
              p_delivery_type?: string
              p_notes?: string
              p_order_ids: string[]
              p_shipped_at?: string
              p_shipping_address?: Json
              p_shipping_cost?: number
              p_shipping_fee?: number
              p_source_map?: Json
              p_tracking_company?: string
              p_tracking_number?: string
              p_tracking_url?: string
              p_warehouse_id?: string
              p_warehouse_map?: Json
            }
            Returns: Json
          }
        | {
            Args: {
              p_created_by: string
              p_delivery_method_id?: string
              p_delivery_type?: string
              p_item_quantities?: Json
              p_lots?: Json
              p_notes?: string
              p_order_ids: string[]
              p_shipped_at?: string
              p_shipping_address?: Json
              p_shipping_cost?: number
              p_shipping_fee?: number
              p_source_map?: Json
              p_tracking_company?: string
              p_tracking_number?: string
              p_tracking_url?: string
              p_warehouse_id?: string
              p_warehouse_map?: Json
            }
            Returns: Json
          }
      duplicate_product_with_variants: {
        Args: { new_name: string; new_sku?: string; target_product_id: string }
        Returns: string
      }
      enqueue_notification: {
        Args: {
          p_event_type: string
          p_payload?: Json
          p_ref_id: string
          p_ref_type: string
        }
        Returns: string
      }
      exchange_currency_fifo: {
        Args: {
          p_amount: number
          p_bank_fee: number
          p_from_account_id: string
          p_receipt_id: string
          p_reference_id: string
          p_to_account_id: string
          p_transaction_date: string
          p_twd_gross_received: number
        }
        Returns: Json
      }
      expire_market_listings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      find_uuid_occurrences: {
        Args: { target: string }
        Returns: {
          column_name: string
          matched_value: string
          table_name: string
        }[]
      }
      fn_create_consistent_snapshot: {
        Args: { p_table_name: string }
        Returns: undefined
      }
      fn_pack_data_version: {
        Args: { p_date: string; p_seq: number }
        Returns: string
      }
      fn_unpack_data_version: {
        Args: { p_version: string }
        Returns: Record<string, unknown>
      }
      get_bound_product_ids: {
        Args: { p_product_id: string }
        Returns: string[]
      }
      get_bound_variant_ids: {
        Args: { p_variant_id: string }
        Returns: string[]
      }
      get_own_warehouse_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      get_po_codes_for_order_items: {
        Args: { p_order_item_ids: string[] }
        Returns: {
          order_item_id: string
          po_codes: string[]
        }[]
      }
      get_public_brand_series: {
        Args: Record<PropertyKey, never>
        Returns: {
          brand_id: string
          brand_name: string
          product_count: number
          series_id: string
          series_name: string
        }[]
      }
      get_public_brands: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          product_count: number
        }[]
      }
      get_public_categories: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          product_count: number
          slug: string
        }[]
      }
      get_public_category_specs: {
        Args: { p_category_id: string }
        Returns: {
          configuration: Json
          sort_order: number
          spec_id: string
          spec_name: string
          spec_type: string
        }[]
      }
      get_public_category_tree: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          name: string
          parent_id: string
          product_count: number
          slug: string
          sort_order: number
        }[]
      }
      get_public_device_models: {
        Args: Record<PropertyKey, never>
        Returns: {
          brand_id: string
          brand_name: string
          id: string
          name: string
          product_count: number
        }[]
      }
      get_public_products: {
        Args: {
          p_brand_ids?: string[]
          p_category_id?: string
          p_distinct_products?: boolean
          p_limit?: number
          p_model_ids?: string[]
          p_offset?: number
          p_product_ids?: string[]
          p_search?: string
        }
        Returns: {
          brand_name: string
          category_id: string
          category_name: string
          category_slug: string
          image_url: string
          item_id: string
          item_slug: string
          model_name: string
          product_code: string
          product_id: string
          product_name: string
          retail_price: number
          spec_values: Json
          variant_barcode: string
          variant_name: string
          variant_sku: string
        }[]
      }
      get_public_products_count: {
        Args: {
          p_brand_ids?: string[]
          p_category_id?: string
          p_distinct_products?: boolean
          p_model_ids?: string[]
          p_product_ids?: string[]
          p_search?: string
        }
        Returns: number
      }
      get_public_spec_options: {
        Args: { p_category_id?: string }
        Returns: {
          configuration: Json
          distinct_values: Json
          spec_id: string
          spec_name: string
          spec_type: string
        }[]
      }
      get_purchase_order_link_items: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_rep_commission_rate: { Args: { _user_id: string }; Returns: number }
      get_shared_consignment_details: {
        Args: { p_identifier: string; p_token: string }
        Returns: Json
      }
      get_shared_customer_statement: {
        Args: { p_statement_id: string; p_token: string }
        Returns: Json
      }
      get_shared_order_details: {
        Args: { p_identifier: string; p_token: string }
        Returns: Json
      }
      get_shared_sales_note_details: {
        Args: { p_identifier: string; p_token: string }
        Returns: Json
      }
      get_store_role: {
        Args: { _store_id: string; _user_id: string }
        Returns: Database["public"]["Enums"]["store_role"]
      }
      get_supplier_product_costs: {
        Args: { p_supplier_id: string }
        Returns: Json
      }
      get_variant_effective_models: {
        Args: { p_variant_id: string }
        Returns: {
          group_name: string
          inherited: boolean
          model_id: string
          name: string
          src: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["system_role"]
          _user_id: string
        }
        Returns: boolean
      }
      import_consignment_batch: {
        Args: { p_created_by?: string; p_rows: Json }
        Returns: Json
      }
      import_currency_opening_balance: {
        Args: {
          p_account_id: string
          p_amount: number
          p_exchange_rate: number
          p_receipt_id: string
          p_source_type: string
          p_transaction_date: string
        }
        Returns: Json
      }
      import_orders_batch: {
        Args: { p_created_by?: string; p_rows: Json }
        Returns: Json
      }
      import_product_batch: { Args: { p_items: Json }; Returns: Json }
      import_purchase_orders_batch: {
        Args: {
          p_created_by?: string
          p_groups: Json
          p_supplier_id: string
          p_warehouse_id?: string
        }
        Returns: Json
      }
      import_purchase_returns_batch: {
        Args: {
          p_account_id?: string
          p_category_id?: string
          p_created_by?: string
          p_groups: Json
          p_post_entries?: boolean
          p_supplier_id: string
        }
        Returns: Json
      }
      import_resolve_item: {
        Args: { p_item_name?: string; p_sku: string }
        Returns: Json
      }
      import_resolve_store: { Args: { p_code: string }; Returns: Json }
      import_resolve_supplier: { Args: { p_code: string }; Returns: Json }
      import_sales_notes_batch: {
        Args: { p_created_by?: string; p_rows: Json }
        Returns: Json
      }
      is_rep: { Args: { _user_id: string }; Returns: boolean }
      is_rep_store: {
        Args: { _store_id: string; _user_id: string }
        Returns: boolean
      }
      is_store_member: {
        Args: { _store_id: string; _user_id: string }
        Returns: boolean
      }
      list_repair_contractors: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          id: string
        }[]
      }
      list_repair_part_batches: {
        Args: { p_product_id: string; p_variant_id: string }
        Returns: {
          id: string
          purchase_order_id: string
          received_at: string
          received_date: string
          remaining: number
          unit_cost: number
        }[]
      }
      list_repair_parts_with_stock: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      list_repair_source_stores: {
        Args: Record<PropertyKey, never>
        Returns: {
          brand: string
          code: string
          id: string
          name: string
        }[]
      }
      list_settleable_shipments: {
        Args: { p_supplier_id?: string }
        Returns: Json
      }
      lock_orders_for_shipping_pool: {
        Args: { p_order_ids: string[] }
        Returns: Json
      }
      mark_corrections_evolved: {
        Args: { p_batch_id?: string; p_ids: string[] }
        Returns: Json
      }
      migrate_historical_specs_to_v6: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      next_consignment_code: {
        Args: { p_shipped_at: string; p_store_id: string }
        Returns: string
      }
      notify_admins: {
        Args: {
          p_link: string
          p_message: string
          p_store_id?: string
          p_title: string
        }
        Returns: undefined
      }
      pay_freight_foreign: {
        Args: {
          p_account_id: string
          p_amount: number
          p_freight_id: string
          p_receipt_id: string
          p_reference_id: string
          p_transaction_date: string
        }
        Returns: Json
      }
      pay_purchase_order_foreign: {
        Args: {
          p_account_id: string
          p_amount: number
          p_purchase_order_id: string
          p_receipt_id: string
          p_transaction_date: string
        }
        Returns: Json
      }
      process_order_return_lines: {
        Args: {
          p_action?: string
          p_category_id?: string
          p_created_by?: string
          p_description?: string
          p_line_ids: string[]
          p_refund_account_id?: string
          p_warehouse_id?: string
        }
        Returns: Json
      }
      process_purchase_return: {
        Args: {
          p_created_by?: string
          p_credit_account_id?: string
          p_items: Json
          p_purchase_order_id: string
          p_reason?: string
          p_warehouse_id?: string
        }
        Returns: Json
      }
      recalculate_inventory: {
        Args: { p_created_by?: string }
        Returns: {
          diff: number
          new_quantity: number
          old_quantity: number
          out_product_id: string
          out_variant_id: string
          out_warehouse_id: string
        }[]
      }
      recalculate_purchase_order_landed_costs: {
        Args: { p_apply?: boolean; p_purchase_order_id: string }
        Returns: Json
      }
      receive_consignment_items: {
        Args: {
          p_consignment_order_id: string
          p_created_by?: string
          p_items: Json
        }
        Returns: undefined
      }
      receive_purchase_items: {
        Args: { p_items: Json; p_lots?: Json; p_warehouse_id?: string }
        Returns: undefined
      }
      reconcile_currency_fifo: {
        Args: { p_account_id: string; p_currency: string }
        Returns: Json
      }
      reconcile_fifo_integrity: {
        Args: { p_product_id?: string; p_variant_id?: string }
        Returns: Json
      }
      reconcile_inventory_balances: {
        Args: { p_created_by?: string }
        Returns: {
          diff: number
          new_quantity: number
          old_quantity: number
          out_product_id: string
          out_variant_id: string
          out_warehouse_id: string
        }[]
      }
      refund_currency_fifo: {
        Args: {
          p_account_id: string
          p_amount: number
          p_original_movement_id: string
          p_receipt_id: string
          p_source_id: string
          p_source_type: string
          p_transaction_date: string
        }
        Returns: Json
      }
      register_batch_rep_commission_payout: {
        Args: {
          p_account_id: string
          p_category_id: string
          p_created_by: string
          p_description: string
          p_paid_date: string
          p_rep_id: string
          p_sales_note_ids: string[]
        }
        Returns: Json
      }
      register_rep_commission_adjustment: {
        Args: {
          p_amount: number
          p_created_by?: string
          p_description?: string
          p_paid_date?: string
          p_rep_id: string
          p_sales_note_id: string
        }
        Returns: Json
      }
      register_rep_commission_payout: {
        Args: {
          p_account_id: string
          p_category_id: string
          p_created_by: string
          p_description: string
          p_note: string
          p_paid_date: string
          p_rep_id: string
          p_sales_note_id: string
        }
        Returns: Json
      }
      register_shipping_settlement: {
        Args: {
          p_account_id: string
          p_category_id: string
          p_created_by: string
          p_description: string
          p_note: string
          p_paid_date: string
          p_period_end: string
          p_period_start: string
          p_shipment_ids: string[]
          p_supplier_id: string
        }
        Returns: Json
      }
      remove_items_from_shipping_pool: {
        Args: { p_created_by: string; p_pool_ids: string[] }
        Returns: Json
      }
      remove_po_from_consolidation: {
        Args: {
          p_consolidation_shipment_id: string
          p_purchase_order_id: string
        }
        Returns: Json
      }
      rename_device_model_group: {
        Args: { p_id: string; p_new_name: string }
        Returns: Json
      }
      reorder_product_images: { Args: { p_image_ids: string[] }; Returns: Json }
      reorder_purchase_order_items: {
        Args: { p_items: Json }
        Returns: undefined
      }
      reorder_repair_parts: { Args: { p_items: Json }; Returns: Json }
      reorder_sales_note_items: { Args: { p_items: Json }; Returns: undefined }
      reorder_shipping_pool_items: {
        Args: { p_items: Json }
        Returns: undefined
      }
      repair_assignee_emails: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          full_name: string
          user_id: string
        }[]
      }
      report_consignment_sale: {
        Args: {
          p_consignment_order_item_id: string
          p_created_by?: string
          p_note?: string
          p_quantity: number
          p_sale_price?: number
        }
        Returns: string
      }
      report_consignment_sale_by_product: {
        Args: {
          p_created_by?: string
          p_note?: string
          p_product_id: string
          p_quantity: number
          p_sale_price?: number
          p_store_id: string
          p_variant_id?: string
        }
        Returns: number
      }
      restore_cancelled_consignment_order: {
        Args: { p_consignment_order_id: string }
        Returns: Json
      }
      retry_failed_notifications: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      return_consignment_items: {
        Args: {
          p_consignment_order_id: string
          p_created_by?: string
          p_items: Json
          p_note?: string
        }
        Returns: undefined
      }
      reverse_consignment_shipment: {
        Args: {
          p_consignment_order_id: string
          p_created_by: string
          p_note?: string
        }
        Returns: Json
      }
      reverse_currency_fifo: {
        Args: {
          p_movement_id: string
          p_reason: string
          p_receipt_id: string
          p_transaction_date: string
        }
        Returns: Json
      }
      revert_order_return_line: {
        Args: { p_created_by?: string; p_order_item_id: string }
        Returns: Json
      }
      revoke_rep_commission_payout: {
        Args: { p_payout_id: string }
        Returns: undefined
      }
      revoke_shipping_settlement: {
        Args: { p_period_id: string }
        Returns: undefined
      }
      search_purchase_orders_by_product: {
        Args: { p_keyword: string }
        Returns: {
          created_at: string
          created_by: string
          currency: string
          exchange_rate: number
          expected_date: string | null
          freight_actual_weight: number | null
          freight_allocation_method: string
          freight_allocation_stale: boolean
          freight_weight_factor: number
          id: string
          landed_total_amount: number | null
          notes: string | null
          order_date: string
          origin_country_code: string | null
          original_total_amount: number | null
          purpose: string
          received_date: string | null
          source_purchase_order_id: string | null
          status: Database["public"]["Enums"]["purchase_order_status"]
          supplier_id: string | null
          supplier_order_number: string | null
          total_amount: number
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "purchase_orders"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      set_doc_delivery_type: {
        Args: { p_delivery_type: string; p_doc_id: string; p_doc_type: string }
        Returns: Json
      }
      set_purchase_order_currency: {
        Args: {
          p_currency: string
          p_exchange_rate: number
          p_origin_country_code?: string
          p_original_total_amount?: number
          p_purchase_order_id: string
        }
        Returns: Json
      }
      settle_consignment: {
        Args: {
          p_account_id?: string
          p_amount: number
          p_consignment_order_id: string
          p_created_by?: string
          p_note?: string
          p_settlement_type: string
        }
        Returns: string
      }
      settle_rep_commission_adjustment: {
        Args: {
          p_adjustment_id: string
          p_entry_id?: string
          p_paid_date: string
        }
        Returns: Json
      }
      share_token_for_code: { Args: { p_code: string }; Returns: string }
      ship_from_pool: {
        Args: {
          p_consignment_override_map?: Json
          p_created_by: string
          p_delivery_method_id?: string
          p_delivery_overrides?: Json
          p_delivery_type?: string
          p_lots?: Json
          p_notes?: string
          p_shipped_at?: string
          p_shipping_address?: Json
          p_shipping_cost?: number
          p_shipping_fee?: number
          p_source_map?: Json
          p_store_ids: string[]
          p_tracking_company?: string
          p_tracking_number?: string
          p_tracking_url?: string
          p_warehouse_id?: string
          p_warehouse_map?: Json
        }
        Returns: Json
      }
      sync_order_po_quantities: {
        Args: {
          p_apply?: boolean
          p_deleted_item_ids?: string[]
          p_items?: Json
          p_order_id: string
          p_overrides?: Json
        }
        Returns: Json
      }
      sync_order_shipped_status: {
        Args: { p_order_ids: string[] }
        Returns: Json
      }
      sync_product_specs_v6: {
        Args: {
          p_category_id: string
          p_entity_id: string
          p_entity_type: Database["public"]["Enums"]["spec_entity_type"]
          p_new_data: Json
        }
        Returns: undefined
      }
      sync_repair_order_payment_status: {
        Args: { p_repair_order_id: string }
        Returns: undefined
      }
      sync_sales_note_payment_status: {
        Args: { p_sales_note_id: string }
        Returns: undefined
      }
      sync_storefront_items: {
        Args: { p_product_id: string }
        Returns: undefined
      }
      sync_supplier_mapping_status: {
        Args: {
          p_is_hidden?: boolean
          p_mapping_id: string
          p_variant_id?: string
          p_variant_status?: string
          p_vendor_product_name?: string
          p_vendor_unit_cost?: number
        }
        Returns: Json
      }
      sync_variant_product_transfer: {
        Args: {
          p_new_product_id: string
          p_old_product_id: string
          p_sync_movements?: boolean
          p_variant_ids: string[]
        }
        Returns: Json
      }
      toggle_order_status: { Args: { p_order_id: string }; Returns: Json }
      transfer_currency_fifo: {
        Args: {
          p_amount: number
          p_fee_amount: number
          p_from_account_id: string
          p_receipt_id: string
          p_reference_id: string
          p_to_account_id: string
          p_transaction_date: string
        }
        Returns: Json
      }
      transition_repair_status: {
        Args: { p_actor?: string; p_new_status: string; p_order_id: string }
        Returns: Json
      }
      unlink_orders_from_purchase_order: {
        Args: { p_order_ids: string[]; p_purchase_order_id: string }
        Returns: Json
      }
      update_consolidation_shipment: {
        Args: {
          p_consolidation_total_weight?: number
          p_customs_clearance_number?: string
          p_date?: string
          p_freight_amount?: number
          p_id: string
          p_name?: string
          p_note?: string
          p_shipping_type?: string
          p_status?: string
          p_warehouse_name?: string
        }
        Returns: Json
      }
      update_order_with_items: {
        Args: {
          p_deleted_item_ids?: string[]
          p_items?: Json
          p_notes?: string
          p_order_id: string
        }
        Returns: Json
      }
      update_purchase_order_with_items: {
        Args: {
          p_deleted_item_ids?: string[]
          p_expected_date?: string
          p_items?: Json
          p_notes?: string
          p_order_date?: string
          p_purchase_order_id: string
          p_purpose?: string
          p_status?: string
          p_supplier_order_number?: string
        }
        Returns: Json
      }
      update_sales_note_shipped_date: {
        Args: { p_date: string; p_sales_note_id: string }
        Returns: undefined
      }
      upsert_brand_product_prices: {
        Args: { p_brand: string; p_products: Json }
        Returns: undefined
      }
      upsert_consolidation_freight_cost: {
        Args: {
          p_amount?: number
          p_consolidation_shipment_id?: string
          p_created_by?: string
          p_freight_type?: string
          p_id?: string
          p_note?: string
          p_paid_date?: string
          p_payment_account_id?: string
          p_payment_status?: string
          p_supplier_id?: string
        }
        Returns: Json
      }
      upsert_product_variant_options_batch: {
        Args: { p_product_id: string; p_variants: Json }
        Returns: Json
      }
      upsert_purchase_freight_cost: {
        Args: {
          p_amount?: number
          p_created_by?: string
          p_currency?: string
          p_exchange_rate?: number
          p_freight_type?: string
          p_id?: string
          p_note?: string
          p_paid_date?: string
          p_payment_account_id?: string
          p_payment_status?: string
          p_purchase_order_id?: string
          p_supplier_id?: string
        }
        Returns: Json
      }
      upsert_rep_product_costs: {
        Args: { p_items: Json; p_rep_id: string }
        Returns: Json
      }
      upsert_repair_checklist_library: {
        Args: { p_category: string; p_item_name: string }
        Returns: undefined
      }
      upsert_repair_part_links: {
        Args: { p_links: Json; p_part_id: string }
        Returns: Json
      }
      upsert_sales_note_deletion_movement: {
        Args: {
          p_batch_id?: string
          p_created_by?: string
          p_order_item_id: string
          p_product_id: string
          p_quantity: number
          p_reference_code?: string
          p_sales_note_id: string
          p_variant_id: string
          p_warehouse_id: string
        }
        Returns: undefined
      }
      upsert_shipment: {
        Args: {
          p_cost?: number
          p_created_by?: string
          p_delivery_method_id?: string
          p_doc_id: string
          p_doc_type: string
          p_fee?: number
          p_fee_payment?: string
          p_note?: string
          p_shipment_id?: string
          p_shipped_at?: string
          p_tracking_company?: string
          p_tracking_number?: string
          p_tracking_url?: string
        }
        Returns: Json
      }
      upsert_store_products_batch: {
        Args: { p_items: Json }
        Returns: undefined
      }
      upsert_variant_options: {
        Args: { p_items: Json; p_variant_id: string }
        Returns: Json
      }
    }
    Enums: {
      invitation_status: "pending" | "accepted" | "expired"
      market_contact_method: "line" | "phone" | "telegram"
      market_listing_status: "active" | "draft" | "completed" | "closed"
      market_listing_type: "buy" | "sell" | "service"
      order_item_status:
        | "waiting"
        | "partial"
        | "shipped"
        | "out_of_stock"
        | "discontinued"
        | "cancelled"
      order_source_type: "frontend" | "admin_proxy" | "consignment"
      order_status: "pending" | "processing" | "shipped"
      payment_status: "unpaid" | "partial" | "paid"
      product_status: "active" | "discontinued" | "preorder" | "sold_out"
      purchase_order_status:
        | "draft"
        | "ordered"
        | "partial_received"
        | "received"
        | "cancelled"
      repair_item_type: "service" | "part"
      repair_order_status:
        | "pending"
        | "diagnosing"
        | "quoting"
        | "awaiting_approval"
        | "awaiting_parts"
        | "repairing"
        | "ready"
        | "delivered"
        | "cancelled"
      sales_note_status: "draft" | "shipped" | "received"
      spec_entity_type: "product" | "variant"
      spec_instance_state: "active" | "orphaned" | "migrated" | "deleted"
      spec_value_type: "string" | "number" | "boolean" | "array" | "object"
      store_role: "founder" | "manager" | "employee"
      system_role: "admin" | "customer" | "rep" | "fixengineer"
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
    Enums: {
      invitation_status: ["pending", "accepted", "expired"],
      market_contact_method: ["line", "phone", "telegram"],
      market_listing_status: ["active", "draft", "completed", "closed"],
      market_listing_type: ["buy", "sell", "service"],
      order_item_status: [
        "waiting",
        "partial",
        "shipped",
        "out_of_stock",
        "discontinued",
        "cancelled",
      ],
      order_source_type: ["frontend", "admin_proxy", "consignment"],
      order_status: ["pending", "processing", "shipped"],
      payment_status: ["unpaid", "partial", "paid"],
      product_status: ["active", "discontinued", "preorder", "sold_out"],
      purchase_order_status: [
        "draft",
        "ordered",
        "partial_received",
        "received",
        "cancelled",
      ],
      repair_item_type: ["service", "part"],
      repair_order_status: [
        "pending",
        "diagnosing",
        "quoting",
        "awaiting_approval",
        "awaiting_parts",
        "repairing",
        "ready",
        "delivered",
        "cancelled",
      ],
      sales_note_status: ["draft", "shipped", "received"],
      spec_entity_type: ["product", "variant"],
      spec_instance_state: ["active", "orphaned", "migrated", "deleted"],
      spec_value_type: ["string", "number", "boolean", "array", "object"],
      store_role: ["founder", "manager", "employee"],
      system_role: ["admin", "customer", "rep", "fixengineer"],
    },
  },
} as const
