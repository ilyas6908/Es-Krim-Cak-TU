import { useEffect, useState } from 'react';
import { Coffee, Cookie, CupSoda, IceCreamCone, Package } from 'lucide-react';
import { Product } from '../types/pos';
import { DEFAULT_IMAGE_BY_ID } from '../data/defaultProducts';

interface ProductVisualProps {
  product: Product;
  className?: string;
}

function getCategoryFallbackIcon(category: Product['category']) {
  switch (category) {
    case 'Cone':
      return IceCreamCone;
    case 'Cup':
      return CupSoda;
    case 'Sundae':
      return Coffee;
    case 'Paket':
      return Package;
    case 'Topping':
    default:
      return Cookie;
  }
}

export function ProductVisual({ product, className = '' }: ProductVisualProps) {
  const rawSrc = product.image !== undefined ? product.image : DEFAULT_IMAGE_BY_ID[product.id];
  const src =
    rawSrc && rawSrc.startsWith('/src/assets/') ? `.${rawSrc}` : rawSrc;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const Icon = getCategoryFallbackIcon(product.category);

  if (src && !imgFailed) {
    return (
      <div className={`relative overflow-hidden bg-[#EEF0F3] ${className}`}>
        <img
          src={src}
          alt={product.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col items-center justify-center gap-1.5 overflow-hidden px-3 text-center ${className}`}
      style={{ backgroundColor: product.accentBg || '#EEF0F3' }}
    >
      <Icon className="h-7 w-7 text-[#475467]/75" strokeWidth={1.6} aria-hidden="true" />
      <span className="font-mono text-[11px] font-medium tracking-tight text-[#667085]">
        {product.sku}
      </span>
    </div>
  );
}
