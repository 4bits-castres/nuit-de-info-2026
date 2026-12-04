import { relations, sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  time,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Horodatages communs à toutes les tables.
 * `updatedAt` est maintenu par la couche repository.
 */
const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
};

/**
 * Un spot de surf (lieu) et les compteurs de fréquentation observés.
 *
 * Les compteurs stockent la dernière observation connue du spot. Ils sont
 * contraints à être positifs ou nuls au niveau de la base.
 */
export const spots = pgTable(
  "spots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    lieu: varchar("lieu", { length: 200 }).notNull(),
    nbBaigneurs: integer("nb_baigneurs").notNull().default(0),
    nbPraticantsActivitesNautiques: integer(
      "nb_praticants_activites_nautiques",
    )
      .notNull()
      .default(0),
    nbBateauxPeche: integer("nb_bateaux_peche").notNull().default(0),
    nbBateauxLoisir: integer("nb_bateaux_loisir").notNull().default(0),
    nbBateauxVoile: integer("nb_bateaux_voile").notNull().default(0),
    ...timestamps,
  },
  (table) => [
    // Unicité insensible à la casse : "La Torche" et "la torche" sont le même spot.
    uniqueIndex("spots_lieu_unique").on(sql`lower(${table.lieu})`),
    check("spots_nb_baigneurs_positif", sql`${table.nbBaigneurs} >= 0`),
    check(
      "spots_nb_praticants_nautiques_positif",
      sql`${table.nbPraticantsActivitesNautiques} >= 0`,
    ),
    check(
      "spots_nb_bateaux_peche_positif",
      sql`${table.nbBateauxPeche} >= 0`,
    ),
    check(
      "spots_nb_bateaux_loisir_positif",
      sql`${table.nbBateauxLoisir} >= 0`,
    ),
    check(
      "spots_nb_bateaux_voile_positif",
      sql`${table.nbBateauxVoile} >= 0`,
    ),
  ],
);

/**
 * Un prélèvement : une session de baignade observée sur un spot.
 *
 * La durée est stockée en minutes et toujours recalculée à partir des heures
 * de début et de fin par la couche service, afin d'éviter toute incohérence.
 */
export const prelevements = pgTable(
  "prelevements",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ville: varchar("ville", { length: 120 }).notNull(),
    spotId: uuid("spot_id")
      .notNull()
      .references(() => spots.id, { onDelete: "restrict" }),
    surfeur: varchar("surfeur", { length: 120 }).notNull(),
    datePrelevement: date("date_prelevement", { mode: "string" }).notNull(),
    heureDebutBaignade: time("heure_debut_baignade", { precision: 0 })
      .notNull(),
    heureFinBaignade: time("heure_fin_baignade", { precision: 0 }).notNull(),
    dureeBaignade: integer("duree_baignade").notNull(),
    ...timestamps,
  },
  (table) => [
    check(
      "prelevements_duree_positive",
      sql`${table.dureeBaignade} > 0`,
    ),
    check(
      "prelevements_heures_coherentes",
      sql`${table.heureFinBaignade} > ${table.heureDebutBaignade}`,
    ),
    index("prelevements_spot_id_idx").on(table.spotId),
    index("prelevements_date_idx").on(table.datePrelevement),
    index("prelevements_ville_idx").on(sql`lower(${table.ville})`),
    index("prelevements_surfeur_idx").on(sql`lower(${table.surfeur})`),
  ],
);

export const spotsRelations = relations(spots, ({ many }) => ({
  prelevements: many(prelevements),
}));

export const prelevementsRelations = relations(prelevements, ({ one }) => ({
  spot: one(spots, {
    fields: [prelevements.spotId],
    references: [spots.id],
  }),
}));

export type Spot = typeof spots.$inferSelect;
export type NewSpot = typeof spots.$inferInsert;
export type Prelevement = typeof prelevements.$inferSelect;
export type NewPrelevement = typeof prelevements.$inferInsert;
