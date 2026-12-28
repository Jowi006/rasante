Pod::Spec.new do |s|
  s.name = 'RasanteCopiloto'
  s.version = '0.1.0'
  s.summary = 'Voz del copiloto de Rasante'
  s.homepage = 'https://example.invalid/rasante'
  s.license = 'MIT'
  s.author = 'Rasante'
  s.platforms = { :ios => '16.4' }
  s.source = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
