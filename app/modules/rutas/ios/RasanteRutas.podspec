Pod::Spec.new do |s|
  s.name = 'RasanteRutas'
  s.version = '0.1.0'
  s.summary = 'Calculador de rutas de Rasante'
  s.homepage = 'https://github.com/Rallista/valhalla-mobile'
  s.license = 'MIT'
  s.author = 'Rasante'
  s.platforms = { :ios => '16.4' }
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  # Valhalla solo se publica como paquete de Swift. React Native trae esta ayuda para usarlo desde aqui.
  spm_dependency(s, url: 'https://github.com/Rallista/valhalla-mobile.git', requirement: { kind: 'exactVersion', version: '0.6.6' }, products: ['Valhalla'])
end
