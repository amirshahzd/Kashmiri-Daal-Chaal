import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MenuImageFx } from '@/components/MenuImageFx';

describe('MenuImageFx', () => {
  it('MIF-001: renders drink condensation effects for drinks category', () => {
    const { container } = render(
      <MenuImageFx categorySlug="drinks">
     <span>Cold drink</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-drink-drips')).toBeInTheDocument();
    expect(container.querySelector('.kdc-food-smoke')).not.toBeInTheDocument();

    expect(container.querySelectorAll('.kdc-drip')).toHaveLength(8);
  });

  it('MIF-002: renders food smoke effects for food category', () => {
    const { container } = render(
      <MenuImageFx categorySlug="food">
      <span>Cold drink</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-food-smoke')).toBeInTheDocument();
    expect(container.querySelector('.kdc-drink-drips')).not.toBeInTheDocument();

    expect(container.querySelectorAll('.kdc-smoke')).toHaveLength(8);
    expect(container.querySelector('.kdc-smoke-bank')).toBeInTheDocument();
  });

  it('MIF-003: uses default variant when no variant is provided', () => {
    const { container } = render(
      <MenuImageFx categorySlug="food">
        <span>Rice and daal</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-img-3d--default')).toBeInTheDocument();
  });

  it('MIF-004: passes a custom compact variant to Image3D', () => {
    const { container } = render(
      <MenuImageFx categorySlug="food" variant="compact">
        <span>Compact image</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-img-3d--compact')).toBeInTheDocument();
  });

  it('MIF-005: passes a custom hero variant to Image3D', () => {
    const { container } = render(
      <MenuImageFx categorySlug="food" variant="hero">
        <span>Hero image</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-img-3d--hero')).toBeInTheDocument();
  });

  it('MIF-006: passes a custom avatar variant to Image3D', () => {
    const { container } = render(
      <MenuImageFx categorySlug="food" variant="avatar">
        <span>Avatar image</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-img-3d--avatar')).toBeInTheDocument();
  });

  it('MIF-007: passes the custom className to the outer image frame', () => {
    const { container } = render(
      <MenuImageFx categorySlug="food" className="custom-image-frame">
        <span>Custom frame</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-img-3d')).toHaveClass(
      'custom-image-frame',
    );
  });

  it('MIF-008: renders its supplied children', () => {
    render(
      <MenuImageFx categorySlug="food">
        <span>Chicken biryani</span>
      </MenuImageFx>,
    );

    expect(screen.getByText('Chicken biryani')).toBeInTheDocument();
  });

  it('MIF-009: renders smoke effects for a non-drink category', () => {
    const { container } = render(
      <MenuImageFx categorySlug="rice">
        <span>Rice</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-food-smoke')).toBeInTheDocument();
    expect(container.querySelector('.kdc-drink-drips')).not.toBeInTheDocument();
  });

  it('MIF-010: renders the image frame structure', () => {
    const { container } = render(
      <MenuImageFx categorySlug="drinks">
        <span>Water</span>
      </MenuImageFx>,
    );

    expect(container.querySelector('.kdc-img-3d-stage')).toBeInTheDocument();
    expect(container.querySelector('.kdc-img-3d-plane')).toBeInTheDocument();
    expect(container.querySelector('.kdc-img-3d-shine')).toBeInTheDocument();
    expect(container.querySelector('.kdc-img-3d-depth')).toBeInTheDocument();
  });
});