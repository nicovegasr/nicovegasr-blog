import type { BindingValue, Bindings } from './scene/trail-state';

/**
 * Paints a frame of bindings onto the markup, touching the DOM only where a value changed.
 *
 * - `data-s="key"`: inline style.
 * - `data-t="key"`: text.
 * - `data-a="attr:key;attr:key"`: attributes.
 * - `data-if="key"`: shown (display: contents) or not.
 * - `<template data-for="key" data-alias="item">`: one copy per list item; inside, `item.field` reads it.
 */

type Scope = Readonly<Record<string, BindingValue>>;

type Binding =
  | {
      readonly kind: 'style' | 'text' | 'if';
      readonly element: HTMLElement | SVGElement;
      readonly key: string;
      last: unknown;
    }
  | {
      readonly kind: 'attribute';
      readonly element: Element;
      readonly attribute: string;
      readonly key: string;
      last: unknown;
    };

type ListItem = { readonly wrapper: HTMLElement; readonly group: BindingGroup };
type List = {
  readonly template: HTMLTemplateElement;
  readonly key: string;
  readonly alias: string;
  readonly items: ListItem[];
};
export type BindingGroup = { readonly bindings: readonly Binding[]; readonly lists: readonly List[] };

const isRecord = (value: BindingValue | undefined): value is { readonly [key: string]: BindingValue } =>
  typeof value === 'object' && !Array.isArray(value);

const resolve = (values: Bindings, scope: Scope, path: string): BindingValue | undefined => {
  const [head = '', ...rest] = path.split('.');
  let value: BindingValue | undefined = head in scope ? scope[head] : values[head];
  for (const part of rest) value = isRecord(value) ? value[part] : undefined;
  return value;
};

const asText = (value: BindingValue | undefined): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

/** Collects the bindings of a node, leaving out what belongs to the items of its lists. */
export const collectBindings = (root: ParentNode, owner: Element | null): BindingGroup => {
  const owned = <Found extends Element>(selector: string): Found[] =>
    [...root.querySelectorAll<Found>(selector)].filter((element) => element.closest('[data-item]') === owner);
  const bindings: Binding[] = [];
  for (const element of owned<HTMLElement | SVGElement>('[data-s]')) {
    bindings.push({ kind: 'style', element, key: element.dataset.s ?? '', last: undefined });
  }
  for (const element of owned<HTMLElement | SVGElement>('[data-t]')) {
    bindings.push({ kind: 'text', element, key: element.dataset.t ?? '', last: undefined });
  }
  for (const element of owned<HTMLElement | SVGElement>('[data-if]')) {
    bindings.push({ kind: 'if', element, key: element.dataset.if ?? '', last: undefined });
  }
  for (const element of owned<HTMLElement | SVGElement>('[data-a]')) {
    for (const pair of (element.dataset.a ?? '').split(';')) {
      const [attribute = '', key = ''] = pair.split(':');
      bindings.push({ kind: 'attribute', element, attribute, key, last: undefined });
    }
  }
  const lists = owned<HTMLTemplateElement>('template[data-for]').map((template) => ({
    template,
    key: template.dataset.for ?? '',
    alias: template.dataset.alias ?? 'item',
    items: [],
  }));
  return { bindings, lists };
};

const paint = (binding: Binding, value: BindingValue | undefined): void => {
  if (binding.kind === 'if') {
    const shown = Boolean(value);
    if (shown !== binding.last) binding.element.style.display = shown ? 'contents' : 'none';
    binding.last = shown;
    return;
  }
  if (value === binding.last) return;
  binding.last = value;
  if (binding.kind === 'attribute') binding.element.setAttribute(binding.attribute, asText(value));
  else if (binding.kind === 'style') binding.element.style.cssText = asText(value);
  else binding.element.textContent = asText(value);
};

const growList = (list: List): void => {
  const wrapper = document.createElement('span');
  wrapper.style.display = 'contents';
  wrapper.dataset.item = '';
  wrapper.append(list.template.content.cloneNode(true));
  (list.items.at(-1)?.wrapper ?? list.template).after(wrapper);
  list.items.push({ wrapper, group: collectBindings(wrapper, wrapper) });
};

export const applyBindings = (group: BindingGroup, values: Bindings, scope: Scope = {}): void => {
  for (const binding of group.bindings) paint(binding, resolve(values, scope, binding.key));
  for (const list of group.lists) {
    const value = resolve(values, scope, list.key);
    const items = Array.isArray(value) ? (value as readonly BindingValue[]) : [];
    while (list.items.length < items.length) growList(list);
    while (list.items.length > items.length) list.items.pop()?.wrapper.remove();
    items.forEach((item, index) => {
      const entry = list.items[index];
      if (entry !== undefined) applyBindings(entry.group, values, { ...scope, [list.alias]: item });
    });
  }
};

/** `data-on="click:key"`: calls the function bound to `key` with the event. */
export const bindEvents = (root: ParentNode, current: () => Bindings): void => {
  for (const element of root.querySelectorAll<HTMLElement>('[data-on]')) {
    const [type = '', key = ''] = (element.dataset.on ?? '').split(':');
    element.addEventListener(type, (event) => {
      const handler = current()[key];
      if (typeof handler === 'function') handler(event);
    });
  }
};
