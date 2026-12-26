import "./style.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix, trierProduits, estTri ,panierVersTexte, texteVersPanier } from "./outils.ts";
import type { Tri } from "./types.ts";
import { ajouterAuPanier, retirerDuPanier, nombreArticles, codeValide, resumeCommande } from "./panier.ts";
import type { LignePanier, Produit } from "./types.ts";
import { quantiteDans } from "./panier.ts";
import { changerQuantite } from "./panier.ts";

function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const messageVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider");
const choixTri = trouver<HTMLSelectElement>("#tri");
const formPromo = trouver<HTMLFormElement>("#form-promo");
const champCode = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");
const zoneSousTotal = trouver<HTMLSpanElement>("#sous-total");
const zoneRemise = trouver<HTMLSpanElement>("#remise");
const zoneLivraison = trouver<HTMLSpanElement>("#livraison");
let codeApplique = "";

let tri: Tri = "aucun";

const CLE = "boutique-panier";
let panier: LignePanier[] = texteVersPanier(localStorage.getItem(CLE), catalogue);

function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = "Ajouter au panier";

    const reste = produit.stock - quantiteDans(panier, produit.id);
  const info = document.createElement("p");

  if (produit.stock === 0) {
    info.textContent = "Rupture de stock";
    bouton.textContent = "Épuisé";
    bouton.disabled = true;
  } else if (reste === 0) {
    info.textContent = "Tout le stock est dans votre panier";
    bouton.textContent = "Stock atteint";
    bouton.disabled = true;
  } else if (reste <= 3) {
    info.textContent = `Plus que ${reste} disponible(s)`;
  } else {
    info.textContent = `En stock : ${reste}`;
  }

  bouton.addEventListener("click", () => {
    panier = ajouterAuPanier(panier, produit);
    afficherPanier();
  });

    carte.append(titre, prix, info, bouton);
     return carte;
}

function creerBouton(texte: string, action: () => void): HTMLButtonElement {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = texte;
  bouton.addEventListener("click", () => {
    action();
    afficherPanier();
  });
  return bouton;
}

function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const li = document.createElement("li");
  const id = ligne.produit.id;

  const moins = creerBouton("-", () => {
    panier = changerQuantite(panier, id, -1);
  });
  const plus = creerBouton("+", () => {
    panier = changerQuantite(panier, id, 1);
  });
  plus.disabled = ligne.quantite >= ligne.produit.stock;
  const retirer = creerBouton("Retirer", () => {
    panier = retirerDuPanier(panier, id);
  });

  const texte = ` ${ligne.produit.nom} : ${formatPrix(ligne.produit.prix * ligne.quantite)} `;
  li.append(moins, ` ${ligne.quantite} `, plus, texte, retirer);
  return li;
}
function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  return catalogue.filter(
    (produit) =>
      (filtreCategorie.value === "toutes" || filtreCategorie.value === produit.categorie) &&
      produit.nom.toLowerCase().includes(texte)
  );
}
function afficherCatalogue(): void {
    const produits = trierProduits(produitsAffiches(), tri);
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

  localStorage.setItem(CLE, panierVersTexte(panier));
function afficherPanier(): void {
  listePanier.replaceChildren(...panier.map(creerLignePanier));
    const resume = resumeCommande(panier, codeApplique);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);
  compteur.textContent = String(nombreArticles(panier));
    messageVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;
    afficherCatalogue();
}

afficherCatalogue();
afficherPanier();

champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);

boutonVider.addEventListener("click", () => {
  if (confirm("Vider le panier ?")) {
    panier = [];
    afficherPanier();
  }
});

choixTri.addEventListener("change", () => {
  if (estTri(choixTri.value)) {
    tri = choixTri.value;
    afficherCatalogue();
  }
});

formPromo.addEventListener("submit", (event) => {
  event.preventDefault();
  codeApplique = champCode.value;
  messagePromo.textContent = codeValide(codeApplique)
    ? "Code TERANGA10 appliqué : 10 % de remise."
    : "Code inconnu.";
  afficherPanier();
});