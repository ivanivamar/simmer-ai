import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { cuisineColor } from '../../core/recipes/cuisine-color';
import { totalMinutes } from '../../core/recipes/recipe';
import type { StoredRecipe } from '../../core/recipes/stored-recipe';
import { Icon } from '../../shared/icon/icon';
import { Tag } from '../../shared/tag/tag';

/** Tarjeta de la cuadrícula de recetas: imagen, título, cocina y tiempo. */
@Component({
  selector: 'app-recipe-card',
  imports: [Icon, RouterLink, Tag],
  template: `
    <a class="card" [routerLink]="link()">
      <span class="image">
        @if (recipe().favorite) {
          <span class="favorite" role="img" aria-label="Favorita">
            <app-icon name="favorite" filled [size]="16" />
          </span>
        }
      </span>
      <span class="body">
        <span class="title">{{ recipe().title }}</span>
        <span class="meta">
          <app-tag [color]="color()">{{ recipe().cuisine }}</app-tag>
          <span class="time"><app-icon name="schedule" [size]="14" />{{ minutes() }} min</span>
        </span>
      </span>
    </a>
  `,
  styles: `
    :host
      display: block
      min-width: 0

    .card
      height: 100%
      border-radius: 22px
      color: var(--ink)
      text-decoration: none
      display: flex
      flex-direction: column
      transition: transform 0.16s ease

      &:hover
        transform: translateY(-3px)

      &:active
        transform: scale(0.98)

      @media (prefers-reduced-motion: reduce)
        transition: none

    .image
      position: relative
      height: 108px
      border-radius: 18px
      background: #1F1F24

      @media (min-width: 720px)
        height: 140px
        border-radius: 20px

    .favorite
      display: flex
      position: absolute
      right: 10px
      bottom: 10px

    .body
      flex-grow: 1
      padding: 10px 4px 0
      display: flex
      flex-direction: column
      gap: 3px

    .title
      font-size: 15px
      line-height: 19px
      font-weight: 600

      @media (min-width: 720px)
        font-size: 16px
        line-height: 21px

    .meta
      margin-top: 5px
      display: flex
      align-items: center
      justify-content: space-between
      gap: 6px

    app-tag
      min-width: 0
      overflow: hidden
      text-overflow: ellipsis

    .time
      flex-shrink: 0
      display: flex
      align-items: center
      gap: 4px
      font-size: 13px
      font-weight: 600
      color: #C9C9D1
  `,
})
export class RecipeCard {
  readonly recipe = input.required<StoredRecipe>();
  readonly link = input.required<string>();

  protected readonly color = computed(() => cuisineColor(this.recipe().cuisine));
  protected readonly minutes = computed(() => totalMinutes(this.recipe()));
}
