
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "categories": {
                  Row: {
                    "id": string,"lettre": string,"nom": string,"priorite": number,"super_lot": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"lettre": string,"nom": string,"priorite"?: number,"super_lot"?: boolean
                  }
                  Update: {
                    "id"?: string,"lettre"?: string,"nom"?: string,"priorite"?: number,"super_lot"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"compteurs_enveloppes": {
                  Row: {
                    "dernier_numero": number,"evenement_id": string,"lettre": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dernier_numero"?: number,"evenement_id": string,"lettre": string
                  }
                  Update: {
                    "dernier_numero"?: number,"evenement_id"?: string,"lettre"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "compteurs_enveloppes_evenement_id_fkey"
      columns: ["evenement_id"]
isOneToOne: false
      referencedRelation: "evenements"
      referencedColumns: ["id"]
    }
                  ]
                },"donateurs": {
                  Row: {
                    "adresse": string | null,"contact": string | null,"cree_le": string,"demo": boolean,"email": string | null,"id": string,"nom": string,"notes": string | null,"telephone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "adresse"?: string | null,"contact"?: string | null,"cree_le"?: string,"demo"?: boolean,"email"?: string | null,"id"?: string,"nom": string,"notes"?: string | null,"telephone"?: string | null
                  }
                  Update: {
                    "adresse"?: string | null,"contact"?: string | null,"cree_le"?: string,"demo"?: boolean,"email"?: string | null,"id"?: string,"nom"?: string,"notes"?: string | null,"telephone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"enveloppes": {
                  Row: {
                    "code": string | null,"cree_le": string,"evenement_id": string,"id": string,"imprimee_le": string | null,"lettre": string,"numero": number,"recompense_id": string,"remise_le": string | null,"remise_par": string | null,"remise_par_nom": string | null,"statut": Database["public"]['Enums']["statut_enveloppe"],"suffixe": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code"?: never,"cree_le"?: string,"evenement_id": string,"id"?: string,"imprimee_le"?: string | null,"lettre": string,"numero": number,"recompense_id": string,"remise_le"?: string | null,"remise_par"?: string | null,"remise_par_nom"?: string | null,"statut"?: Database["public"]['Enums']["statut_enveloppe"],"suffixe": string
                  }
                  Update: {
                    "code"?: never,"cree_le"?: string,"evenement_id"?: string,"id"?: string,"imprimee_le"?: string | null,"lettre"?: string,"numero"?: number,"recompense_id"?: string,"remise_le"?: string | null,"remise_par"?: string | null,"remise_par_nom"?: string | null,"statut"?: Database["public"]['Enums']["statut_enveloppe"],"suffixe"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "enveloppes_evenement_id_fkey"
      columns: ["evenement_id"]
isOneToOne: false
      referencedRelation: "evenements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enveloppes_recompense_id_fkey"
      columns: ["recompense_id"]
isOneToOne: false
      referencedRelation: "recompenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "enveloppes_remise_par_fkey"
      columns: ["remise_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    }
                  ]
                },"evenements": {
                  Row: {
                    "cree_le": string,"date_evenement": string | null,"demo": boolean,"enveloppes_vendues": number | null,"id": string,"nom": string,"prix_enveloppe_cents": number,"type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"date_evenement"?: string | null,"demo"?: boolean,"enveloppes_vendues"?: number | null,"id"?: string,"nom": string,"prix_enveloppe_cents"?: number,"type"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"date_evenement"?: string | null,"demo"?: boolean,"enveloppes_vendues"?: number | null,"id"?: string,"nom"?: string,"prix_enveloppe_cents"?: number,"type"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"invitations": {
                  Row: {
                    "cree_le": string,"cree_par": string | null,"expire_le": string,"id": string,"note": string | null,"role": Database["public"]['Enums']["role_membre"],"token_hash": string,"utilisee_le": string | null,"utilisee_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"cree_par"?: string | null,"expire_le"?: string,"id"?: string,"note"?: string | null,"role"?: Database["public"]['Enums']["role_membre"],"token_hash": string,"utilisee_le"?: string | null,"utilisee_par"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"cree_par"?: string | null,"expire_le"?: string,"id"?: string,"note"?: string | null,"role"?: Database["public"]['Enums']["role_membre"],"token_hash"?: string,"utilisee_le"?: string | null,"utilisee_par"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_cree_par_fkey"
      columns: ["cree_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_utilisee_par_fkey"
      columns: ["utilisee_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    }
                  ]
                },"mots_cles": {
                  Row: {
                    "categorie_id": string,"id": string,"mot": string
                  }
                  ComputedFields: never
                  Insert: {
                    "categorie_id": string,"id"?: string,"mot": string
                  }
                  Update: {
                    "categorie_id"?: string,"id"?: string,"mot"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mots_cles_categorie_id_fkey"
      columns: ["categorie_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    }
                  ]
                },"profils": {
                  Row: {
                    "actif": boolean,"cree_le": string,"id": string,"nom": string,"role": Database["public"]['Enums']["role_membre"]
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"cree_le"?: string,"id": string,"nom": string,"role"?: Database["public"]['Enums']["role_membre"]
                  }
                  Update: {
                    "actif"?: boolean,"cree_le"?: string,"id"?: string,"nom"?: string,"role"?: Database["public"]['Enums']["role_membre"]
                  }
                  Relationships: [
                    
                  ]
                },"recompenses": {
                  Row: {
                    "categorie_forcee": boolean,"categorie_id": string | null,"collecte": Database["public"]['Enums']["statut_collecte"],"cree_le": string,"cree_par": string | null,"donateur_id": string | null,"evenement_id": string,"id": string,"jeu": Database["public"]['Enums']["jeu"],"modifie_le": string,"nom": string,"notes": string | null,"photo_path": string | null,"quantite": number,"remerciement_envoye": boolean,"valeur_cents": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "categorie_forcee"?: boolean,"categorie_id"?: string | null,"collecte"?: Database["public"]['Enums']["statut_collecte"],"cree_le"?: string,"cree_par"?: string | null,"donateur_id"?: string | null,"evenement_id": string,"id"?: string,"jeu"?: Database["public"]['Enums']["jeu"],"modifie_le"?: string,"nom": string,"notes"?: string | null,"photo_path"?: string | null,"quantite"?: number,"remerciement_envoye"?: boolean,"valeur_cents"?: number | null
                  }
                  Update: {
                    "categorie_forcee"?: boolean,"categorie_id"?: string | null,"collecte"?: Database["public"]['Enums']["statut_collecte"],"cree_le"?: string,"cree_par"?: string | null,"donateur_id"?: string | null,"evenement_id"?: string,"id"?: string,"jeu"?: Database["public"]['Enums']["jeu"],"modifie_le"?: string,"nom"?: string,"notes"?: string | null,"photo_path"?: string | null,"quantite"?: number,"remerciement_envoye"?: boolean,"valeur_cents"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "recompenses_categorie_id_fkey"
      columns: ["categorie_id"]
isOneToOne: false
      referencedRelation: "categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recompenses_cree_par_fkey"
      columns: ["cree_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recompenses_donateur_id_fkey"
      columns: ["donateur_id"]
isOneToOne: false
      referencedRelation: "donateurs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "recompenses_evenement_id_fkey"
      columns: ["evenement_id"]
isOneToOne: false
      referencedRelation: "evenements"
      referencedColumns: ["id"]
    }
                  ]
                },"reglages": {
                  Row: {
                    "evenement_courant_id": string | null,"id": boolean,"seuil_super_lot_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "evenement_courant_id"?: string | null,"id"?: boolean,"seuil_super_lot_cents"?: number
                  }
                  Update: {
                    "evenement_courant_id"?: string | null,"id"?: boolean,"seuil_super_lot_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "reglages_evenement_courant_id_fkey"
      columns: ["evenement_courant_id"]
isOneToOne: false
      referencedRelation: "evenements"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "_nouvelle_invitation":
{ Args: { "p_cree_par": string,"p_jours": number,"p_note": string,"p_role": Database["public"]['Enums']["role_membre"] }; Returns: string
                           },
"accepter_invitation":
{ Args: { "p_nom": string,"p_token": string,"p_user_id": string }; Returns: Database["public"]['Enums']["role_membre"]
                           },
"annuler_remise":
{ Args: { "p_code": string }; Returns: boolean
                           },
"claim_envelope":
{ Args: { "p_code": string }; Returns: Json
                           },
"creer_invitation":
{ Args: { "p_jours"?: number,"p_note"?: string,"p_role"?: Database["public"]['Enums']["role_membre"] }; Returns: string
                           },
"creer_invitation_initiale":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"est_bureau":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"est_membre":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"evenement_courant":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hacher_token":
{ Args: { "p_token": string }; Returns: string
                           },
"id_utilisateur_par_email":
{ Args: { "p_email": string }; Returns: string
                           },
"marquer_imprimees":
{ Args: { "p_ids": (string)[] }; Returns: number
                           },
"normaliser_code":
{ Args: { "p_saisie": string }; Returns: string
                           },
"ping":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"role_courant":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["role_membre"]
                           },
"suffixe_aleatoire":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"synchroniser_enveloppes":
{ Args: { "p_recompense_id": string }; Returns: undefined
                           },
"verifier_invitation":
{ Args: { "p_token": string }; Returns: {
              "expire_le": string,"role": Database["public"]['Enums']["role_membre"]
            }[]
                           }
          }
          Enums: {
            "jeu": "tombola"|"loto","role_membre": "bureau"|"benevole","statut_collecte": "a_recuperer"|"recu","statut_enveloppe": "creee"|"imprimee"|"remise"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "jeu": ["tombola", "loto"],"role_membre": ["bureau", "benevole"],"statut_collecte": ["a_recuperer", "recu"],"statut_enveloppe": ["creee", "imprimee", "remise"]
          }
        }
} as const
