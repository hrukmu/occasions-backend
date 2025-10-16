import subprocess, os

try:
  
  print("=====================")
  print("Generating migrations")
  print("=====================")
  createMigrationResult = subprocess.check_output(["npm", "run", "bigbang:migrations:generate"])
  print(createMigrationResult)
  
  
  print("===================")
  print("Applying migrations")
  print("===================")
  applyMigrationResult = subprocess.check_output(["npm", "run", "bigbang:migrations:up"])
  print(applyMigrationResult)
  
  # os.system("npm run bigbang:migrations:up")

except subprocess.CalledProcessError as e:
  
  if "No changes in database schema were found" in str(e.output):
    print("No Changes in database schema")
  
  else:
    print("Error Output :") 
    print(e.output)
    raise Exception("Error occurred while applying migrations")


try:
    print("===================")
    print("Applying Direct migrations")
    print("===================")
    applyMigrationResult = subprocess.check_output(["npm", "run", "bigbang:migrations:up"])
    print(applyMigrationResult)
    print(subprocess.CalledProcessError)

except subprocess.CalledProcessError as e:
    if "No migrations are pending" in str(e.output):
        print("No Changes in migrations")
    else:
        print("Error Output :") 
        print(e.output)
        raise Exception("Error occurred while applying migrations")
