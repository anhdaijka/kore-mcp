import { useEffect, useMemo, useState } from "react";
import { Check, Clock, Flame, ShoppingCart, Trash2, Utensils } from "lucide-react";
import {
  mealieAdapter,
  type MealieAppliance,
  type MealieRecipe,
} from "../../lib/connectors/mealie";
import { useSatelliteQuery } from "../../lib/query/useSatelliteQuery";
import { useConnectorMode } from "../../kernel/useConnectorMode";
import { kernelBus } from "../../kernel/kernelBus";
import { SatelliteWindowShell } from "./SatelliteWindowShell";

interface ShoppingListItem {
  id: string;
  label: string;
  fromRecipe: string;
  checked: boolean;
}

const APPLIANCES: Array<"All" | MealieAppliance> = [
  "All",
  "Air Fryer",
  "Rice Cooker",
  "Skillet",
  "No-Cook",
];

const MACRO_FILTERS = ["All", "High Protein", "Low Carb", "Under 20m"] as const;

export function MealieRecipesApp() {
  const endpoint = useConnectorMode((s) => s.getEndpoint("mealie"));
  const { data: recipes, status, asOf, warning, isFetching, refetch } = useSatelliteQuery(
    mealieAdapter,
    "mealie",
  );

  const [tab, setTab] = useState<"recipes" | "shopping">("recipes");
  const [applianceFilter, setApplianceFilter] = useState<"All" | MealieAppliance>("All");
  const [macroFilter, setMacroFilter] = useState<string>("All");
  const [sentRecipeId, setSentRecipeId] = useState<string | null>(null);
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>([
    {
      id: "shop-seed-1",
      label: "250g 0% Greek yogurt",
      fromRecipe: "Shared Weekly Staples",
      checked: false,
    },
    {
      id: "shop-seed-2",
      label: "1.5kg jasmine rice",
      fromRecipe: "Shared Weekly Staples",
      checked: true,
    },
  ]);

  // Listen for Mealie cross-actions on kernelBus so Shopping List tab stays live-synced
  useEffect(() => {
    return kernelBus.on("kore:cross-action", (event) => {
      if (event.action !== "mealie:send-shopping-list") return;
      const recipeTitle = String(event.payload?.recipeTitle ?? "Recipe");
      const rawIngredients = Array.isArray(event.payload?.ingredients)
        ? (event.payload.ingredients as string[])
        : [];
      if (rawIngredients.length === 0) return;

      setShoppingList((prev) => {
        const existingLabels = new Set(prev.map((i) => i.label.toLowerCase()));
        const additions: ShoppingListItem[] = rawIngredients
          .filter((ing) => !existingLabels.has(ing.toLowerCase()))
          .map((ing, idx) => ({
            id: `shop-${Date.now()}-${idx}`,
            label: ing,
            fromRecipe: recipeTitle,
            checked: false,
          }));
        return [...additions, ...prev];
      });
    });
  }, []);

  const filteredRecipes = useMemo(() => {
    return (recipes ?? []).filter((r) => {
      const appOk = applianceFilter === "All" || r.appliance === applianceFilter;
      const macroOk = macroFilter === "All" || r.macroTags.includes(macroFilter);
      return appOk && macroOk;
    });
  }, [recipes, applianceFilter, macroFilter]);

  const handleSendToShoppingList = (recipe: MealieRecipe) => {
    kernelBus.emit("kore:cross-action", {
      fromApp: "sat-mealie-recipes",
      targetApp: "system-finder",
      action: "mealie:send-shopping-list",
      payload: {
        recipeId: recipe.id,
        recipeTitle: recipe.title,
        ingredients: recipe.ingredients,
        workspaceId: "shared",
      },
    });
    setSentRecipeId(recipe.id);
    window.setTimeout(() => setSentRecipeId(null), 2600);
  };

  const toggleItem = (id: string) => {
    setShoppingList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)),
    );
  };

  const clearChecked = () => {
    setShoppingList((prev) => prev.filter((item) => !item.checked));
  };

  const uncheckedCount = shoppingList.filter((i) => !i.checked).length;

  return (
    <SatelliteWindowShell
      icon="utensils"
      accentColor="#F59E0B"
      title="Mealie Recipes"
      subtitle="Quick-prep recipes by appliance & macros · Shared Shopping List via kernelBus"
      status={status}
      asOf={asOf}
      originalAppUrl={endpoint || "http://localhost:9925"}
      onRefresh={() => void refetch()}
      isFetching={isFetching}
      warning={warning}
    >
      <div className="p-4 space-y-4">
        {/* Segmented Control */}
        <div
          className="inline-flex rounded-xl p-1"
          style={{
            background: "var(--kore-surface-2)",
            border: "1px solid var(--kore-border)",
          }}
        >
          <button
            type="button"
            onClick={() => setTab("recipes")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            style={{
              background: tab === "recipes" ? "var(--kore-accent)" : "transparent",
              color: tab === "recipes" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <Utensils size={12} />
            <span>Quick-Prep Recipes ({recipes?.length ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("shopping")}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-medium cursor-pointer"
            style={{
              background: tab === "shopping" ? "var(--kore-accent)" : "transparent",
              color: tab === "shopping" ? "#FFFFFF" : "var(--kore-text-secondary)",
            }}
          >
            <ShoppingCart size={12} />
            <span>Shared Shopping List ({uncheckedCount})</span>
          </button>
        </div>

        {/* RECIPES TAB */}
        {tab === "recipes" && (
          <div className="space-y-3">
            {/* Appliance & Macro Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {APPLIANCES.map((app) => (
                  <button
                    key={app}
                    type="button"
                    onClick={() => setApplianceFilter(app)}
                    className="rounded-lg px-2.5 py-1 text-[11px] font-medium cursor-pointer"
                    style={{
                      background:
                        applianceFilter === app
                          ? "var(--kore-accent)"
                          : "var(--kore-surface-2)",
                      color:
                        applianceFilter === app
                          ? "#FFFFFF"
                          : "var(--kore-text-secondary)",
                    }}
                  >
                    {app}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MACRO_FILTERS.map((mf) => (
                  <button
                    key={mf}
                    type="button"
                    onClick={() => setMacroFilter(mf)}
                    className="rounded-lg px-2 py-1 text-[10px] font-medium cursor-pointer"
                    style={{
                      background:
                        macroFilter === mf
                          ? "rgba(245, 158, 11, 0.22)"
                          : "var(--kore-surface-2)",
                      color:
                        macroFilter === mf
                          ? "var(--kore-warning)"
                          : "var(--kore-text-secondary)",
                    }}
                  >
                    {mf}
                  </button>
                ))}
              </div>
            </div>

            {/* Recipe Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredRecipes.map((recipe) => (
                <article
                  key={recipe.id}
                  className="rounded-xl p-4 flex flex-col justify-between gap-3"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                  }}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span
                          className="inline-block rounded px-1.5 py-0.5 text-[10px] font-medium mb-1"
                          style={{
                            background: "rgba(245, 158, 11, 0.16)",
                            color: "var(--kore-warning)",
                          }}
                        >
                          {recipe.appliance}
                        </span>
                        <h3 className="text-[13px] font-semibold leading-snug">{recipe.title}</h3>
                      </div>
                      <span
                        className="kore-tabular inline-flex items-center gap-1 text-[11px] shrink-0"
                        style={{ color: "var(--kore-text-secondary)" }}
                      >
                        <Clock size={11} />
                        <span>{recipe.prepMinutes}m</span>
                      </span>
                    </div>

                    {/* Macro Strip */}
                    <div
                      className="kore-tabular grid grid-cols-4 gap-1.5 rounded-lg p-2 text-center text-[10px]"
                      style={{ background: "var(--kore-surface-1)" }}
                    >
                      <div>
                        <div className="font-semibold flex items-center justify-center gap-0.5">
                          <Flame size={10} style={{ color: "var(--kore-warning)" }} />
                          {recipe.macros.kcal}
                        </div>
                        <div style={{ color: "var(--kore-text-muted)" }}>kcal</div>
                      </div>
                      <div>
                        <div className="font-semibold" style={{ color: "var(--kore-success)" }}>
                          {recipe.macros.proteinG}g
                        </div>
                        <div style={{ color: "var(--kore-text-muted)" }}>Protein</div>
                      </div>
                      <div>
                        <div className="font-semibold">{recipe.macros.carbsG}g</div>
                        <div style={{ color: "var(--kore-text-muted)" }}>Carbs</div>
                      </div>
                      <div>
                        <div className="font-semibold">{recipe.macros.fatG}g</div>
                        <div style={{ color: "var(--kore-text-muted)" }}>Fat</div>
                      </div>
                    </div>

                    {/* Ingredients */}
                    <ul
                      className="space-y-0.5 text-[11px] pl-3.5 list-disc"
                      style={{ color: "var(--kore-text-secondary)" }}
                    >
                      {recipe.ingredients.map((ing) => (
                        <li key={ing}>{ing}</li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSendToShoppingList(recipe)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-medium text-white cursor-pointer hover:opacity-90 active:scale-[0.99] transition-transform"
                    style={{
                      background:
                        sentRecipeId === recipe.id ? "var(--kore-success)" : "var(--kore-accent)",
                    }}
                  >
                    {sentRecipeId === recipe.id ? (
                      <>
                        <Check size={12} />
                        <span>Sent to Shared Shopping List & Inbox</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart size={12} />
                        <span>Send Ingredients to Shared Shopping List</span>
                      </>
                    )}
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* SHARED SHOPPING LIST TAB */}
        {tab === "shopping" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-[12px]" style={{ color: "var(--kore-text-secondary)" }}>
                Synced with Shared Workspace Capture Inbox via{" "}
                <code className="font-mono text-[11px]">kernelBus</code>
              </div>
              <button
                type="button"
                onClick={clearChecked}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] cursor-pointer hover:bg-white/10"
                style={{
                  background: "var(--kore-surface-2)",
                  border: "1px solid var(--kore-border)",
                  color: "var(--kore-text-secondary)",
                }}
              >
                <Trash2 size={11} />
                <span>Clear Checked</span>
              </button>
            </div>

            <div className="space-y-1.5">
              {shoppingList.length === 0 ? (
                <div
                  className="rounded-xl p-6 text-center text-[12px]"
                  style={{
                    background: "var(--kore-surface-2)",
                    border: "1px solid var(--kore-border)",
                    color: "var(--kore-text-muted)",
                  }}
                >
                  Shopping list is empty. Send ingredients from any recipe card.
                </div>
              ) : (
                shoppingList.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    className="w-full rounded-xl px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                    style={{
                      background: "var(--kore-surface-2)",
                      border: "1px solid var(--kore-border)",
                      opacity: item.checked ? 0.55 : 1,
                    }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-4 w-4 rounded flex items-center justify-center shrink-0"
                        style={{
                          background: item.checked
                            ? "var(--kore-success)"
                            : "var(--kore-surface-3)",
                          color: "#FFFFFF",
                        }}
                      >
                        {item.checked && <Check size={10} />}
                      </span>
                      <span
                        className={`text-[12px] truncate ${item.checked ? "line-through" : "font-medium"}`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <span
                      className="text-[10px] shrink-0"
                      style={{ color: "var(--kore-text-muted)" }}
                    >
                      {item.fromRecipe}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </SatelliteWindowShell>
  );
}
