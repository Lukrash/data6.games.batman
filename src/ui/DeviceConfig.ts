function isPlainObject(value: any): value is Record<string, any>{ return value && typeof value === 'object' && !Array.isArray(value); }

function merge(base: Record<string, any>, override: Record<string, any>): Record<string, any>{
  const result = Object.assign({}, base);
  for(const key of Object.keys(override)){
    result[key] = isPlainObject(result[key]) && isPlainObject(override[key]) ? merge(result[key], override[key]) : override[key];
  }
  return result;
}

// Devuelve la configuración con las propiedades "mobile" fusionadas encima si el dispositivo es móvil.
// Se aplica a cualquier objeto de los JSON (menú, entidad o elemento del HUD) y se propaga a "entities" y "elements".
export function resolveDeviceConfig<T>(config: T): T {
  if(!isPlainObject(config)) return config;
  const { mobile, ...rest } = config as Record<string, any>;
  let result: Record<string, any> = rest;
  if(window.IsMobileDevice && isPlainObject(mobile)) result = merge(rest, mobile);
  for(const listName of ['entities', 'elements']){
    if(Array.isArray(result[listName])) result[listName] = result[listName].map(resolveDeviceConfig);
  }
  return result as T;
}
