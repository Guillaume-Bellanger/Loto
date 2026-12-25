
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
                    "cartons_stock": number | null,"cree_le": string,"date_evenement": string | null,"demo": boolean,"enveloppes_vendues": number | null,"id": string,"loto_hors_app_cents": number | null,"nom": string,"prix_enveloppe_cents": number,"type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cartons_stock"?: number | null,"cree_le"?: string,"date_evenement"?: string | null,"demo"?: boolean,"enveloppes_vendues"?: number | null,"id"?: string,"loto_hors_app_cents"?: number | null,"nom": string,"prix_enveloppe_cents"?: number,"type"?: string | null
                  }
                  Update: {
                    "cartons_stock"?: number | null,"cree_le"?: string,"date_evenement"?: string | null,"demo"?: boolean,"enveloppes_vendues"?: number | null,"id"?: string,"loto_hors_app_cents"?: number | null,"nom"?: string,"prix_enveloppe_cents"?: number,"type"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"formules_cartons": {
                  Row: {
                    "actif": boolean,"cree_le": string,"id": string,"nb_cartons": number,"nom": string,"ordre": number,"prix_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"cree_le"?: string,"id"?: string,"nb_cartons": number,"nom": string,"ordre"?: number,"prix_cents": number
                  }
                  Update: {
                    "actif"?: boolean,"cree_le"?: string,"id"?: string,"nb_cartons"?: number,"nom"?: string,"ordre"?: number,"prix_cents"?: number
                  }
                  Relationships: [
                    
                  ]
                },"invitations": {
                  Row: {
                    "cree_le": string,"cree_par": string | null,"expire_le": string,"id": string,"nb_inscrits": number,"note": string | null,"reutilisable": boolean,"role": Database["public"]['Enums']["role_membre"],"token_hash": string,"token_lien": string | null,"utilisee_le": string | null,"utilisee_par": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"cree_par"?: string | null,"expire_le"?: string,"id"?: string,"nb_inscrits"?: number,"note"?: string | null,"reutilisable"?: boolean,"role"?: Database["public"]['Enums']["role_membre"],"token_hash": string,"token_lien"?: string | null,"utilisee_le"?: string | null,"utilisee_par"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"cree_par"?: string | null,"expire_le"?: string,"id"?: string,"nb_inscrits"?: number,"note"?: string | null,"reutilisable"?: boolean,"role"?: Database["public"]['Enums']["role_membre"],"token_hash"?: string,"token_lien"?: string | null,"utilisee_le"?: string | null,"utilisee_par"?: string | null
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
                },"lignes_vente": {
                  Row: {
                    "formule_id": string | null,"id": string,"libelle": string,"nb_cartons": number,"prix_unitaire_cents": number,"produit_id": string | null,"quantite": number,"vente_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "formule_id"?: string | null,"id"?: string,"libelle": string,"nb_cartons"?: number,"prix_unitaire_cents": number,"produit_id"?: string | null,"quantite": number,"vente_id": string
                  }
                  Update: {
                    "formule_id"?: string | null,"id"?: string,"libelle"?: string,"nb_cartons"?: number,"prix_unitaire_cents"?: number,"produit_id"?: string | null,"quantite"?: number,"vente_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lignes_vente_formule_id_fkey"
      columns: ["formule_id"]
isOneToOne: false
      referencedRelation: "formules_cartons"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lignes_vente_produit_id_fkey"
      columns: ["produit_id"]
isOneToOne: false
      referencedRelation: "produits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lignes_vente_vente_id_fkey"
      columns: ["vente_id"]
isOneToOne: false
      referencedRelation: "ventes"
      referencedColumns: ["id"]
    }
                  ]
                },"lots_partie": {
                  Row: {
                    "cree_le": string,"gagnant": string | null,"id": string,"ordre": number,"partie_id": string,"rang": Database["public"]['Enums']["rang_loto"],"recompense_id": string,"remis": boolean,"remis_le": string | null,"remis_par": string | null,"remis_par_nom": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"gagnant"?: string | null,"id"?: string,"ordre"?: number,"partie_id": string,"rang": Database["public"]['Enums']["rang_loto"],"recompense_id": string,"remis"?: boolean,"remis_le"?: string | null,"remis_par"?: string | null,"remis_par_nom"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"gagnant"?: string | null,"id"?: string,"ordre"?: number,"partie_id"?: string,"rang"?: Database["public"]['Enums']["rang_loto"],"recompense_id"?: string,"remis"?: boolean,"remis_le"?: string | null,"remis_par"?: string | null,"remis_par_nom"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "lots_partie_partie_id_fkey"
      columns: ["partie_id"]
isOneToOne: false
      referencedRelation: "parties"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lots_partie_recompense_id_fkey"
      columns: ["recompense_id"]
isOneToOne: false
      referencedRelation: "recompenses"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "lots_partie_remis_par_fkey"
      columns: ["remis_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    }
                  ]
                },"menus_repas": {
                  Row: {
                    "actif": boolean,"cree_le": string,"evenement_id": string,"id": string,"nom": string,"ordre": number,"prix_cents": number
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"cree_le"?: string,"evenement_id": string,"id"?: string,"nom": string,"ordre"?: number,"prix_cents": number
                  }
                  Update: {
                    "actif"?: boolean,"cree_le"?: string,"evenement_id"?: string,"id"?: string,"nom"?: string,"ordre"?: number,"prix_cents"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "menus_repas_evenement_id_fkey"
      columns: ["evenement_id"]
isOneToOne: false
      referencedRelation: "evenements"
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
                },"mouvements_stock": {
                  Row: {
                    "cree_le": string,"cree_par": string | null,"cree_par_nom": string | null,"delta": number,"id": string,"motif": Database["public"]['Enums']["motif_stock"],"produit_id": string,"vente_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"cree_par"?: string | null,"cree_par_nom"?: string | null,"delta": number,"id"?: string,"motif": Database["public"]['Enums']["motif_stock"],"produit_id": string,"vente_id"?: string | null
                  }
                  Update: {
                    "cree_le"?: string,"cree_par"?: string | null,"cree_par_nom"?: string | null,"delta"?: number,"id"?: string,"motif"?: Database["public"]['Enums']["motif_stock"],"produit_id"?: string,"vente_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "mouvements_stock_cree_par_fkey"
      columns: ["cree_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mouvements_stock_produit_id_fkey"
      columns: ["produit_id"]
isOneToOne: false
      referencedRelation: "produits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "mouvements_stock_vente_id_fkey"
      columns: ["vente_id"]
isOneToOne: false
      referencedRelation: "ventes"
      referencedColumns: ["id"]
    }
                  ]
                },"parties": {
                  Row: {
                    "cree_le": string,"evenement_id": string,"id": string,"nom": string | null,"numero": number,"terminee": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "cree_le"?: string,"evenement_id": string,"id"?: string,"nom"?: string | null,"numero": number,"terminee"?: boolean
                  }
                  Update: {
                    "cree_le"?: string,"evenement_id"?: string,"id"?: string,"nom"?: string | null,"numero"?: number,"terminee"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "parties_evenement_id_fkey"
      columns: ["evenement_id"]
isOneToOne: false
      referencedRelation: "evenements"
      referencedColumns: ["id"]
    }
                  ]
                },"produit_composants": {
                  Row: {
                    "composant_id": string,"produit_id": string,"quantite": number
                  }
                  ComputedFields: never
                  Insert: {
                    "composant_id": string,"produit_id": string,"quantite"?: number
                  }
                  Update: {
                    "composant_id"?: string,"produit_id"?: string,"quantite"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "produit_composants_composant_id_fkey"
      columns: ["composant_id"]
isOneToOne: false
      referencedRelation: "produits"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "produit_composants_produit_id_fkey"
      columns: ["produit_id"]
isOneToOne: false
      referencedRelation: "produits"
      referencedColumns: ["id"]
    }
                  ]
                },"produits": {
                  Row: {
                    "actif": boolean,"categorie": Database["public"]['Enums']["categorie_produit"],"cree_le": string,"evenement_id": string,"id": string,"nom": string,"ordre": number,"prix_cents": number,"seuil_alerte": number | null,"stock": number | null,"stock_prevu": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actif"?: boolean,"categorie"?: Database["public"]['Enums']["categorie_produit"],"cree_le"?: string,"evenement_id": string,"id"?: string,"nom": string,"ordre"?: number,"prix_cents": number,"seuil_alerte"?: number | null,"stock"?: number | null,"stock_prevu"?: number | null
                  }
                  Update: {
                    "actif"?: boolean,"categorie"?: Database["public"]['Enums']["categorie_produit"],"cree_le"?: string,"evenement_id"?: string,"id"?: string,"nom"?: string,"ordre"?: number,"prix_cents"?: number,"seuil_alerte"?: number | null,"stock"?: number | null,"stock_prevu"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "produits_evenement_id_fkey"
      columns: ["evenement_id"]
isOneToOne: false
      referencedRelation: "evenements"
      referencedColumns: ["id"]
    }
                  ]
                },"profils": {
                  Row: {
                    "a_ete_bureau": boolean,"actif": boolean,"cree_le": string,"id": string,"mail_verifie_le": string | null,"nom": string,"role": Database["public"]['Enums']["role_membre"]
                  }
                  ComputedFields: never
                  Insert: {
                    "a_ete_bureau"?: boolean,"actif"?: boolean,"cree_le"?: string,"id": string,"mail_verifie_le"?: string | null,"nom": string,"role"?: Database["public"]['Enums']["role_membre"]
                  }
                  Update: {
                    "a_ete_bureau"?: boolean,"actif"?: boolean,"cree_le"?: string,"id"?: string,"mail_verifie_le"?: string | null,"nom"?: string,"role"?: Database["public"]['Enums']["role_membre"]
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
                },"reservation_lignes": {
                  Row: {
                    "menu_id": string,"quantite": number,"reservation_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "menu_id": string,"quantite": number,"reservation_id": string
                  }
                  Update: {
                    "menu_id"?: string,"quantite"?: number,"reservation_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reservation_lignes_menu_id_fkey"
      columns: ["menu_id"]
isOneToOne: false
      referencedRelation: "menus_repas"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reservation_lignes_reservation_id_fkey"
      columns: ["reservation_id"]
isOneToOne: false
      referencedRelation: "reservations"
      referencedColumns: ["id"]
    }
                  ]
                },"reservations": {
                  Row: {
                    "arrive": boolean,"arrive_le": string | null,"arrive_par_nom": string | null,"couverts": number,"cree_le": string,"cree_par": string | null,"demo": boolean,"email": string | null,"evenement_id": string,"id": string,"mode_paiement": Database["public"]['Enums']["mode_paiement"] | null,"modifie_le": string,"montant_cents": number,"nom": string,"notes": string | null,"paye": boolean,"paye_le": string | null,"paye_par_nom": string | null,"reference_externe": string | null,"source": Database["public"]['Enums']["source_reservation"],"telephone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "arrive"?: boolean,"arrive_le"?: string | null,"arrive_par_nom"?: string | null,"couverts": number,"cree_le"?: string,"cree_par"?: string | null,"demo"?: boolean,"email"?: string | null,"evenement_id": string,"id"?: string,"mode_paiement"?: Database["public"]['Enums']["mode_paiement"] | null,"modifie_le"?: string,"montant_cents"?: number,"nom": string,"notes"?: string | null,"paye"?: boolean,"paye_le"?: string | null,"paye_par_nom"?: string | null,"reference_externe"?: string | null,"source"?: Database["public"]['Enums']["source_reservation"],"telephone"?: string | null
                  }
                  Update: {
                    "arrive"?: boolean,"arrive_le"?: string | null,"arrive_par_nom"?: string | null,"couverts"?: number,"cree_le"?: string,"cree_par"?: string | null,"demo"?: boolean,"email"?: string | null,"evenement_id"?: string,"id"?: string,"mode_paiement"?: Database["public"]['Enums']["mode_paiement"] | null,"modifie_le"?: string,"montant_cents"?: number,"nom"?: string,"notes"?: string | null,"paye"?: boolean,"paye_le"?: string | null,"paye_par_nom"?: string | null,"reference_externe"?: string | null,"source"?: Database["public"]['Enums']["source_reservation"],"telephone"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "reservations_cree_par_fkey"
      columns: ["cree_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reservations_evenement_id_fkey"
      columns: ["evenement_id"]
isOneToOne: false
      referencedRelation: "evenements"
      referencedColumns: ["id"]
    }
                  ]
                },"ventes": {
                  Row: {
                    "annulee": boolean,"annulee_le": string | null,"annulee_par": string | null,"caisse": Database["public"]['Enums']["caisse"],"client_id": string,"cree_par": string | null,"cree_par_nom": string | null,"enregistre_le": string,"evenement_id": string,"id": string,"mode_paiement": Database["public"]['Enums']["mode_paiement"],"total_cents": number,"vendu_le": string
                  }
                  ComputedFields: never
                  Insert: {
                    "annulee"?: boolean,"annulee_le"?: string | null,"annulee_par"?: string | null,"caisse": Database["public"]['Enums']["caisse"],"client_id": string,"cree_par"?: string | null,"cree_par_nom"?: string | null,"enregistre_le"?: string,"evenement_id": string,"id"?: string,"mode_paiement": Database["public"]['Enums']["mode_paiement"],"total_cents": number,"vendu_le"?: string
                  }
                  Update: {
                    "annulee"?: boolean,"annulee_le"?: string | null,"annulee_par"?: string | null,"caisse"?: Database["public"]['Enums']["caisse"],"client_id"?: string,"cree_par"?: string | null,"cree_par_nom"?: string | null,"enregistre_le"?: string,"evenement_id"?: string,"id"?: string,"mode_paiement"?: Database["public"]['Enums']["mode_paiement"],"total_cents"?: number,"vendu_le"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ventes_annulee_par_fkey"
      columns: ["annulee_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ventes_cree_par_fkey"
      columns: ["cree_par"]
isOneToOne: false
      referencedRelation: "profils"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "ventes_evenement_id_fkey"
      columns: ["evenement_id"]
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
"_stock_ligne":
{ Args: { "p_motif": Database["public"]['Enums']["motif_stock"],"p_produit": string,"p_quantite": number,"p_sens": number,"p_vente": string }; Returns: undefined
                           },
"accepter_invitation":
{ Args: { "p_nom": string,"p_token": string,"p_user_id": string }; Returns: Database["public"]['Enums']["role_membre"]
                           },
"annuler_remise":
{ Args: { "p_code": string }; Returns: boolean
                           },
"annuler_remise_lot":
{ Args: { "p_lot_id": string }; Returns: boolean
                           },
"annuler_vente":
{ Args: { "p_vente_id": string }; Returns: boolean
                           },
"cartons_restants":
{ Args: Record<PropertyKey, never>; Returns: {
              "sortis": number,"stock": number
            }[]
                           },
"claim_envelope":
{ Args: { "p_code": string }; Returns: Json
                           },
"creer_invitation":
{ Args: { "p_jours"?: number,"p_note"?: string,"p_reutilisable"?: boolean,"p_role"?: Database["public"]['Enums']["role_membre"] }; Returns: string
                           },
"creer_invitation_initiale":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"emails_membres":
{ Args: Record<PropertyKey, never>; Returns: {
              "email": string,"id": string
            }[]
                           },
"enregistrer_reservation":
{ Args: { "p_email": string,"p_id": string,"p_lignes": Json,"p_mode": Database["public"]['Enums']["mode_paiement"],"p_nom": string,"p_notes": string,"p_paye": boolean,"p_telephone": string }; Returns: string
                           },
"enregistrer_vente":
{ Args: { "p_caisse": Database["public"]['Enums']["caisse"],"p_client_id": string,"p_lignes": Json,"p_mode": Database["public"]['Enums']["mode_paiement"],"p_vendu_le"?: string }; Returns: Json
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
"fermer_sessions":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"hacher_token":
{ Args: { "p_token": string }; Returns: string
                           },
"id_utilisateur_par_email":
{ Args: { "p_email": string }; Returns: string
                           },
"liste_arrivees":
{ Args: Record<PropertyKey, never>; Returns: {
              "arrive": boolean,"arrive_le": string,"couverts": number,"id": string,"menus": string,"montant_cents": number,"nom": string,"paye": boolean
            }[]
                           },
"marquer_imprimees":
{ Args: { "p_ids": (string)[] }; Returns: number
                           },
"marquer_mail_verifie":
{ Args: { "p_session_id": string,"p_user_id": string }; Returns: boolean
                           },
"mouvement_stock":
{ Args: { "p_motif": Database["public"]['Enums']["motif_stock"],"p_produit_id": string,"p_quantite": number }; Returns: number
                           },
"normaliser_code":
{ Args: { "p_saisie": string }; Returns: string
                           },
"ping":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"pointer_arrivee":
{ Args: { "p_arrive": boolean,"p_mode"?: Database["public"]['Enums']["mode_paiement"],"p_reservation_id": string }; Returns: boolean
                           },
"remettre_lot":
{ Args: { "p_gagnant"?: string,"p_lot_id": string }; Returns: Json
                           },
"role_courant":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]['Enums']["role_membre"]
                           },
"session_ouverte":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"suffixe_aleatoire":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"synchroniser_enveloppes":
{ Args: { "p_recompense_id": string }; Returns: undefined
                           },
"terminer_partie":
{ Args: { "p_partie_id": string,"p_terminee"?: boolean }; Returns: undefined
                           },
"verifier_invitation":
{ Args: { "p_token": string }; Returns: {
              "expire_le": string,"role": Database["public"]['Enums']["role_membre"]
            }[]
                           }
          }
          Enums: {
            "caisse": "cartons"|"buvette","categorie_produit": "boissons"|"sale"|"sucre"|"repas","jeu": "tombola"|"loto","mode_paiement": "cb"|"especes"|"cheque"|"helloasso"|"offert","motif_stock": "vente"|"annulation"|"entree"|"correction","rang_loto": "quine"|"double_quine"|"carton_plein","role_membre": "bureau"|"benevole","source_reservation": "bureau"|"formulaire"|"helloasso","statut_collecte": "a_recuperer"|"recu","statut_enveloppe": "creee"|"imprimee"|"remise"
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
            "caisse": ["cartons", "buvette"],"categorie_produit": ["boissons", "sale", "sucre", "repas"],"jeu": ["tombola", "loto"],"mode_paiement": ["cb", "especes", "cheque", "helloasso", "offert"],"motif_stock": ["vente", "annulation", "entree", "correction"],"rang_loto": ["quine", "double_quine", "carton_plein"],"role_membre": ["bureau", "benevole"],"source_reservation": ["bureau", "formulaire", "helloasso"],"statut_collecte": ["a_recuperer", "recu"],"statut_enveloppe": ["creee", "imprimee", "remise"]
          }
        }
} as const
